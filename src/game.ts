export const houses = ["Ironhold", "Blackthorn", "Dawnwatch"];
export const names = [
  "Aldric",
  "Rowan",
  "Gareth",
  "Elara",
  "Finn",
  "Osric",
  "Imani",
  "Corvin",
  "Darius",
  "Isolde",
  "Edric",
  "Seraph",
  "Outlaw",
  "Raider",
  "Blackguard",
  "Dread King",
];
export const ranks = [2, 1, 1, 2, 0, 0, 2, 3, 3, 3, 4, 4];
export const house = [0, 1, 1, 2, 0, 1, 2, 0, 0, 1, 2, 2];
export const roles = [
  "Guardian",
  "Ranger",
  "Reaver",
  "Cleric",
  "Ranger",
  "Guardian",
  "Cleric",
  "Reaver",
  "Guardian",
  "Ranger",
  "Reaver",
  "Cleric",
  "Ranger",
  "Reaver",
  "Guardian",
  "Reaver",
];
export const skills = {
  Guardian: [
    "Shield bash",
    "Heavy strike. Draws attacks until the next round.",
  ],
  Ranger: ["Piercing shot", "Strikes the weakest foe for double damage."],
  Reaver: ["Cleave", "Damages the entire enemy line."],
  Cleric: ["Sunlit vow", "Restores health to the most wounded ally."],
} as Record<string, string[]>;
export const rarity = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];
export const slots = [
  "Helm",
  "Pauldrons",
  "Chestplate",
  "Gauntlets",
  "Greaves",
  "Boots",
];
export const sets = [
  "Vanguard",
  "Marauder",
  "Vitality",
  "Windrider",
  "Marksman",
  "Executioner",
];
export const stats = [
  "DEF",
  "ATK",
  "HP",
  "Speed",
  "Crit chance",
  "Crit damage",
];
export const setBonus = [15, 15, 15, 10, 12, 30];
const mains = [
  [2, 0],
  [0, 2, 5],
  [2, 0, 1],
  [1, 4, 5],
  [2, 0, 1],
  [3, 2, 1],
];
export const chapters = ["The King's Road", "Blackwood", "The Frozen Pass"];
export const scenery = ["road", "wood", "keep"];
export const stages = [
  "Outrider Camp",
  "Watch Hill",
  "Stonebridge",
  "Lion’s Gate",
  "Highcastle",
  "Thorn Hollow",
  "Wolf Trail",
  "Old Mill",
  "Broken Spire",
  "Briar Hold",
  "Snowfields",
  "Rime Valley",
  "Icefall",
  "Last Ascent",
  "Winter Throne",
];
export const code = (i: number) => Math.floor(i / 5) + 1 + "–" + ((i % 5) + 1);
export const level = (s: number) => s + 1;
export const enemies = (s: number) =>
  s % 5 === 4 ? [14, 13, 12, 15] : s % 2 ? [12, 14, 13, 12] : [12, 13, 13, 12];
export const bounty = (s: number, first: boolean) => ({
  gold: 150 + s * 40,
  shards: first ? 100 : 10,
});
export const pool = (s: number) => [
  Math.floor(s / 5) * 2,
  Math.floor(s / 5) * 2 + 1,
];
export type Gear = {
  id: string;
  slot: number;
  set: number;
  rank: number;
  tier: number;
  plus: number;
  main: number;
  subs: [number, number][];
  owner: number | null;
};
export type Save = {
  version: 1;
  gold: number;
  shards: number;
  cleared: number;
  team: number[];
  roster: number[];
  xp: number[];
  gear: Gear[];
  epic: number;
  legend: number;
};
// Older saves can have four starters and no reserve to pick from.
export function withReserves(save: Save): Save {
  if (save.roster.length > 4) return save;
  const reserves = [4, 5, 0, 1, 2, 3]
    .filter((id) => !save.roster.includes(id))
    .slice(0, 2);
  const xp = save.xp.slice();
  for (const id of reserves) xp[id] = Math.max(xp[id], save.cleared * 100);
  return { ...save, roster: [...save.roster, ...reserves], xp };
}
export function fresh(): Save {
  return {
    version: 1,
    gold: 1500,
    shards: 1200,
    cleared: 0,
    team: [0, 1, 2, 3],
    roster: [0, 1, 2, 3, 4, 5],
    xp: Array(12).fill(0),
    gear: [],
    epic: 0,
    legend: 0,
  };
}
export const knightLevel = (save: Save, id: number) =>
  Math.min(30, 1 + Math.floor(save.xp[id] / 100));
const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
export function summon(save: Save, count: number) {
  if (save.shards < count * 100 || ![1, 10].includes(count)) return [];
  const draws: { id: number; duplicate: boolean }[] = [];
  for (let i = 0; i < count; i++) {
    save.shards -= 100;
    const roll = Math.random();
    const rank =
      ++save.legend >= 80 || roll < 0.01
        ? 4
        : save.epic >= 9 || roll < 0.05
          ? 3
          : roll < 0.25
            ? 2
            : roll < 0.6
              ? 1
              : 0;
    if (rank === 4) save.legend = 0;
    save.epic = rank >= 3 ? 0 : save.epic + 1;
    const id = pick(ranks.flatMap((r, j) => (r === rank ? [j] : [])));
    const duplicate = save.roster.includes(id);
    if (duplicate) save.gold += 200 * (rank + 1);
    else {
      save.roster.push(id);
      save.xp[id] = save.cleared * 100;
    }
    draws.push({ id, duplicate });
  }
  return draws;
}
export function mainValue(item: Gear) {
  return (
    Math.round(
      (item.tier + 1) *
        (1 + item.plus / 5) *
        (item.main === 5 ? 1.6 : item.main === 3 ? 0.6 : 1) *
        10,
    ) / 10
  );
}
function rollSub(item: Gear) {
  const options = stats
    .map((_, i) => i)
    .filter((i) => i !== item.main && !item.subs.some(([k]) => k === i));
  if (item.subs.length < 4) item.subs.push([pick(options), 0]);
  const sub =
    item.subs.length === 4 && item.plus > 0 && item.rank + item.plus / 4 > 4
      ? pick(item.subs)
      : item.subs.at(-1)!;
  sub[1] += Math.ceil((item.tier + 1) * (0.35 + Math.random() * 0.65));
}
export function drop(s: number): Gear {
  const slot = pick([0, 1, 2, 3, 4, 5]);
  const roll = Math.random() + s * 0.009;
  const rank =
    roll > 0.98 ? 4 : roll > 0.85 ? 3 : roll > 0.55 ? 2 : roll > 0.2 ? 1 : 0;
  const tier = Math.min(6, 1 + Math.floor(s / 3) + pick([0, 1]));
  const item: Gear = {
    slot,
    set: pick(pool(s)),
    tier,
    rank,
    plus: 0,
    id: crypto.randomUUID(),
    main: pick(mains[slot]),
    subs: [],
    owner: null,
  };
  for (let i = 0; i < rank; i++) rollSub(item);
  return item;
}
export const cost = (item: Gear) => 50 * (item.plus + 1);
export function enhance(save: Save, item: Gear) {
  if (item.plus >= 16 || save.gold < cost(item)) return;
  save.gold -= cost(item);
  item.plus++;
  if (item.plus % 4 === 0) rollSub(item);
}
export function equip(save: Save, item: Gear, id: number | null) {
  if (id !== null && !save.roster.includes(id)) return;
  for (const g of save.gear)
    if (g.owner === id && g.slot === item.slot) g.owner = null;
  item.owner = id;
}
export function reward(save: Save, s: number) {
  if (s > save.cleared || !stages[s]) throw Error("Stage unavailable");
  const { gold, shards } = bounty(s, s === save.cleared);
  save.gold += gold;
  save.shards += shards;
  save.team.forEach((id) => (save.xp[id] += s === save.cleared ? 100 : 35));
  save.cleared = Math.max(save.cleared, s + 1);
  save.gear.unshift(drop(s));
}
export function attributes(save: Save, id: number) {
  const items = save.gear.filter((g) => g.owner === id);
  const bonuses = sets.map(
    (_, i) =>
      Math.floor(items.filter((g) => g.set === i).length / 2) * setBonus[i],
  );
  for (const g of items) {
    bonuses[g.main] += mainValue(g);
    for (const [k, v] of g.subs) bonuses[k] += v;
  }
  const scale = 1 + (knightLevel(save, id) - 1) * 0.095 + ranks[id] * 0.065;
  const guardian = roles[id] === "Guardian";
  const base = [
    guardian ? 56 : 30,
    guardian ? 69 : roles[id] === "Cleric" ? 74 : 89,
    guardian ? 540 : 395,
    roles[id] === "Ranger" ? 128 : 100,
  ];
  const [def, atk, hp, speed] = base.map((v, i) =>
    Math.round(v * (i === 3 ? 1 : scale) * (1 + bonuses[i] / 100)),
  );
  return {
    def,
    atk,
    hp,
    speed,
    crit: 10 + bonuses[4],
    damage: 150 + bonuses[5],
  };
}
