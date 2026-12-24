import { heirloomIndex } from "./kingdom/heirlooms";
import { castings, type Casting, type GoldsmithTrack } from "./gems";
import { masteryBonus } from "./mastery";
import recruits from "./realms.json" with { type: "json" };
export const realmUnits = recruits;
export const realmUnit = (id: number) =>
  realmUnits.find((unit) => unit.id === id);
// Matches the baked proportions in art/realms.py, measured from the sole.
export const proportions = (id: number) => {
  const race = realmUnit(id)?.race;
  const [body, head] =
    race === "Goblin"
      ? [0.68, 1.02]
      : race === "Dwarf"
        ? [0.72, 1.15]
        : race === "Hobgoblin"
          ? [1.035, 1.05]
          : [1, 1];
  return { body, head, eye: (676 * body + 61 * head) * 0.00265 };
};
export const houses = [
  "Ironhold",
  "Blackthorn",
  "Dawnwatch",
  "Lethwyn",
  "Karth Deep",
  "Cinderclan",
];
// Tower defenders occupy enemy-only IDs after the three royal courts.
export const mages = [60, 61, 62, 63];
export const sovereigns = [65, 66, 67];
export const isSovereign = (id: number) => sovereigns.includes(id);
export const focusElement = (id: number) =>
  id === 65 ? 1 : id === 66 ? 2 : mages.indexOf(id);
export const hasFocus = (id: number) => focusElement(id) >= 0;
export const veyr = 60,
  wyvern = 64;
export const drake = (id: number) => id === 16 || id === wyvern;
export const elements = ["Fire", "Ice", "Earth", "Air"];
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
  "Ashwing",
  "Flamus",
  "Malrec",
  ...realmUnits.map((u) => u.name),
  "Veyr",
  "Nivara",
  "Orren",
  "Zephyra",
  "Vesperwing",
  "Ice Queen",
  "Lich Emperor",
  "Magma Titan",
];
// IDs are persisted. Enemy-only slots 12–16 stay in place.
export const flamus = 17,
  malrec = 18;
export const epicGuarantee = 20;
export const guarantees = (save: Save) =>
  save.kingdom ? { epic: 10, legend: 30 } : { epic: epicGuarantee, legend: 80 };
export const mythicalGuarantee = 1000;
export const ranks = [
  2,
  1,
  1,
  2,
  0,
  0,
  2,
  3,
  3,
  3,
  4,
  4,
  -1,
  -1,
  -1,
  -1,
  -1,
  5,
  4,
  ...realmUnits.map((u) => u.rank),
  5,
  5,
  5,
  5,
  3,
  5,
  5,
  5,
];
export const heroes = [
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  flamus,
  ...realmUnits.filter((u) => u.hero).map((u) => u.id),
];
export const xpSlots = Math.max(...heroes) + 1;
export const isHero = (id: number) => heroes.includes(id);
export const specialArt = (id: number) => id === flamus || id === malrec;
export const specialAtlas = "/flame-and-shadow.webp";
export const specialFull = "/flame-and-shadow-full.webp";
export const house = [
  0,
  1,
  1,
  2,
  0,
  1,
  2,
  0,
  0,
  1,
  2,
  2,
  -1,
  -1,
  -1,
  -1,
  -1,
  0,
  -1,
  ...realmUnits.map((u) => (u.race === "Elf" ? 3 : u.race === "Dwarf" ? 4 : 5)),
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
];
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
  "Dragon",
  "Ranger",
  "Cleric",
  ...realmUnits.map((u) => u.role),
  "Mage",
  "Mage",
  "Mage",
  "Mage",
  "Wyvern",
  "Mage",
  "Mage",
  "Reaver",
];
export const skills = {
  Mage: ["Elemental magic", "Commands an element from the Tower."],
  Wyvern: ["Venom", "Poisons a target for two turns."],
  Dragon: [
    "Furnace breath",
    "Every hit adds Burn. Furnace breath adds two stacks to all foes. Each stack deals 3% of max HP at turn start, then one expires.",
  ],
  Guardian: [
    "Shield bash",
    "Heavy strike. Draws attacks until the next round.",
  ],
  Ranger: ["Piercing shot", "Strikes the weakest foe for double damage."],
  Reaver: ["Cleave", "Damages the entire enemy line."],
  Cleric: ["Sunlit vow", "Restores health to the most wounded ally."],
} as Record<string, string[]>;
export const rarity = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythical",
];
export const slots = [
  "Helm",
  "Pauldrons",
  "Chestplate",
  "Gauntlets",
  "Greaves",
  "Boots",
  "Weapon",
];
export const sets = [
  "Vanguard",
  "Marauder",
  "Vitality",
  "Windrider",
  "Marksman",
  "Executioner",
  "Oracle",
  "Glacier",
  "Hoarfrost",
  "Purity",
  "Aegis",
  "Bloodmoon",
  "Revenant",
  "Viper",
  "Inferno",
  "Ravager",
  "Tempest",
  "Siege",
];
export const stats = [
  "DEF",
  "ATK",
  "HP",
  "Speed",
  "Crit chance",
  "Crit damage",
  "Accuracy",
  "Resistance",
];
// Gear rolls have one decimal place. Keep full precision inside combat.
export function statText(index: number, raw: number, change = false) {
  const value = Math.round(raw * 10) / 10;
  if (change && !value) return "";
  return (
    (change && value > 0 ? "+" : "") +
    value +
    (index === 4 || index === 5 ? "%" : "")
  );
}
export const setBonus = [15, 15, 15, 10, 12, 30, 25, 25];
export const mains = [
  [2, 0],
  [0, 2, 5],
  [2, 0, 1],
  [1, 4, 5],
  [2, 0, 1],
  [3, 2, 1],
  [1, 4, 5],
];
export const chapters = [
  "The King's Road",
  "Blackwood",
  "The Frozen Pass",
  "The Emerald Court",
  "Karth Deep",
  "The Cinder Throne",
];
export const numerals = ["I", "II", "III", "IV", "V", "VI"];
export const scenery = [
  "road",
  "wood",
  "keep",
  "lethwyn",
  "karth",
  "cinder",
  "ice",
  "crypt",
  "forge",
  "eternal",
];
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
  "Orchard of Glass",
  "Silver Crossing",
  "Hawkspire",
  "The Thorn Garden",
  "Lethwyn Palace",
  "Slate Descent",
  "The Green Vault",
  "Anvil Bridge",
  "The Bell Foundry",
  "Durgrim’s Keep",
  "Reedwater",
  "The Chain Pits",
  "Rust Rampart",
  "The Black Gate",
  "Basalt Citadel",
];
export const code = (i: number) => Math.floor(i / 5) + 1 + "–" + ((i % 5) + 1);
export const difficulties = ["Normal", "Hard", "Nightmare"];
export const maxLevel = 30;
export const xpPerLevel = 100;
export const level = (s: number, d = 0) => 1 + s + d * stages.length;
export function cleared(save: Save, d = save.difficulty ?? 0) {
  return [save.cleared, save.hardCleared ?? 0, save.nightmareCleared ?? 0][d];
}
export const totalCleared = (save: Save) =>
  difficulties.reduce((sum, _, d) => sum + cleared(save, d), 0);
export const unlocked = (save: Save, d: number) =>
  Number.isInteger(d) &&
  !!difficulties[d] &&
  (d === 0 ||
    cleared(save, d - 1) === stages.length ||
    (save.legacyUnlock ?? 0) >= d);
export function changeDifficulty(save: Save, d: number) {
  if (unlocked(save, d)) save.difficulty = d;
}
// Every trio offers all six sets. Star weights and rarity weights are
// independent, in thousandths. Both the loot preview and the draw use these.
const stars = [
  [845, 155, 0, 0, 0, 0],
  [570, 395, 35, 0, 0, 0],
  [0, 735, 265, 0, 0, 0],
  [0, 510, 430, 60, 0, 0],
  [0, 0, 735, 235, 30, 0],
  [0, 0, 565, 370, 60, 5],
  [0, 0, 440, 440, 105, 15],
  [0, 0, 300, 490, 175, 35],
  [0, 0, 120, 540, 275, 65],
  [0, 0, 0, 480, 400, 120],
];
export function lootTable(s: number, hard = false) {
  const step = s + (hard ? 15 : 0);
  const legend = 2 + step + (hard ? Math.floor((s + 1) * 1.4) : 0);
  const epic = 20 + step * 3;
  const rare = 95 + step * 6;
  const uncommon = 290 + step;
  const common = 1000 - legend - epic - rare - uncommon;
  const tiers = stars[Math.floor(step / 3)];
  return {
    tiers,
    rarities: [common, uncommon, rare, epic, legend],
    min: tiers.findIndex((n) => n > 0) + 1,
    max: tiers.length - [...tiers].reverse().findIndex((n) => n > 0),
  };
}
export const gearTier = (s: number) => lootTable(s).min;
export function weightedIndex(weights: number[], random = Math.random) {
  let roll = Math.floor(random() * 1000);
  for (const [index, chance] of weights.entries()) {
    if (roll < chance) return index;
    roll -= chance;
  }
  throw Error("Invalid drop weights");
}
// The outer patrols include local recruits. The royal guard and kings
// are enemy-only. Each castle holds its king until the fifth stage.
export const royalRoad = [
  [19, 20, 22, 23],
  [20, 24, 50, 21],
  [25, 23, 50, 22],
  [26, 20, 24, 49],
  [50, 22, 49, 51],
  [30, 52, 29, 31],
  [52, 34, 32, 31],
  [54, 33, 52, 30],
  [53, 52, 35, 34],
  [52, 53, 54, 55],
  [56, 40, 39, 42],
  [44, 56, 41, 43],
  [58, 42, 44, 56],
  [57, 46, 58, 43],
  [56, 58, 57, 59],
];
export const enemies = (s: number) =>
  s >= 15
    ? royalRoad[s - 15].slice()
    : s === 13
      ? [12, 14, 13, malrec]
      : s % 5 === 4
        ? [14, 13, 12, 15]
        : s % 2
          ? [12, 14, 13, 12]
          : [12, 13, 13, 12];
export const campaignXp = (enemyLevel: number, first: boolean) =>
  first
    ? 100 + 25 * Math.floor((enemyLevel - 1) / 15)
    : 35 + 2 * (enemyLevel - 1);
export const bounty = (s: number, first: boolean, d = 0) => ({
  gold: 150 + (level(s, d) - 1) * 40,
  xp: campaignXp(level(s, d), first),
});
// Each trio of dragon hunts offers all six sets at the same star tier.
export const pool = (s: number) => [(s % 3) * 2, (s % 3) * 2 + 1];
export const weaponSlot = 6;
export const weaponNames = {
  sword: "Sword",
  axe: "Axe",
  bow: "Bow",
  shield: "Shield",
  clericStaff: "Cleric staff",
  mageStaff: "Mage staff",
} as const;
export type Weapon = keyof typeof weaponNames;
export const weapons = Object.keys(weaponNames) as Weapon[];
// Match the grips in art/knights.py. Osric fights with his shield alone.
const roleWeapon: Record<string, Weapon | undefined> = {
  Guardian: "sword",
  Reaver: "axe",
  Ranger: "bow",
  Cleric: "clericStaff",
  Mage: "mageStaff",
};
export const weaponFor = (id: number): Weapon | undefined =>
  id === 5 ? "shield" : roleWeapon[roles[id]];
export const obtainableWeapons = weapons.filter((w) =>
  heroes.some((id) => weaponFor(id) === w),
);
// Bonus treasures never replace the normal seven-slot gear roll.
export const treasureNames = {
  signet: "Cinder Signet",
  coalheart: "Coalheart",
  reliquary: "Reliquary of Ash",
  rimewall: "Rimewall",
  vesper: "Vesper",
  thornwake: "Thornwake",
  sunderspark: "Sunderspark",
  ashes: "Ashes of the First King",
} as const;
export type TreasureKey = keyof typeof treasureNames;
export const treasureKeys = Object.keys(treasureNames) as TreasureKey[];
// Keep the original Dragon counter in place. Each of the other bosses
// has an independent guarantee even when kingdoms share the same hall.
export type HoardTrack = { wins: number; misses: number; target?: TreasureKey };
export const dragonTreasures: TreasureKey[] = [
  "signet",
  "coalheart",
  "reliquary",
  "ashes",
];
export const vaults: TreasureKey[][] = [
  ["vesper", "rimewall"],
  ["thornwake"],
  ["sunderspark"],
];
export const vaultFor = (key: TreasureKey) =>
  vaults.findIndex((keys) => keys.includes(key));
export const treasurePool = (hall: number) =>
  hall === -1 ? dragonTreasures : vaults[hall];
export const trackFor = (s: Save, hall: number) =>
  hall === -1 ? s.hoard : s.vaults?.[hall];
function storeTrack(s: Save, hall: number, value: HoardTrack) {
  if (hall === -1) s.hoard = value;
  else (s.vaults ??= {})[hall] = value;
}
export function targetTreasure(s: Save, key: TreasureKey) {
  const hall = vaultFor(key);
  const track = trackFor(s, hall) ?? { wins: 0, misses: 0 };
  if (track.target === key) delete track.target;
  else track.target = key;
  storeTrack(s, hall, track);
}
export const relicArms: Partial<
  Record<TreasureKey, { weapon: Weapon; set: number; main: number }>
> = {
  coalheart: { weapon: "sword", set: 14, main: 1 },
  rimewall: { weapon: "shield", set: 10, main: 0 },
  vesper: { weapon: "clericStaff", set: 9, main: 1 },
  thornwake: { weapon: "bow", set: 13, main: 1 },
  sunderspark: { weapon: "axe", set: 15, main: 1 },
};
export const isRing = (slot: number) => slot === 7 || slot === 8;
export const ringSlots = [7, 8];
export const gearSlots = [...slots, "Ring I", "Ring II", "Amulet"];
export const isJewel = (g: Gear) => g.slot > weaponSlot;
export const family = (g: Gear) =>
  heirloomIndex(g.regalia) >= 0
    ? "Campaign heirloom"
    : g.jewel
      ? "Goldsmith"
      : isJewel(g)
        ? "Ashwing’s hoard"
        : sets[g.set];
export const hoardGuarantee = (hall = -1) => (hall < 0 ? 8 : 12);
export const hoardChance = (hard: boolean, hall = -1) =>
  hall < 0 ? (hard ? 0.2 : 0.125) : hard ? 0.12 : 0.06;
// Dungeon stages are zero-based. Kingdoms uses the deep reward band.
export const relicTier = (stage: number) => (stage < 3 ? 2 : stage < 7 ? 3 : 4);
export function nextTreasure(s: Save, hall = -1) {
  return (
    trackFor(s, hall)?.target ??
    treasurePool(hall).find((key) => !s.gear.some((g) => g.treasure === key)) ??
    treasurePool(hall)[0]
  );
}
export function guaranteedTreasure(save: Save, hall = -1) {
  const track = trackFor(save, hall);
  return !track?.wins || track.misses + 1 >= hoardGuarantee(hall)
    ? nextTreasure(save, hall)
    : undefined;
}
export function hoardProgress(save: Save, hall = -1) {
  const track = trackFor(save, hall);
  const wins = track?.wins ? hoardGuarantee(hall) - track.misses : 1;
  return (
    treasureNames[nextTreasure(save, hall)] +
    " · " +
    (wins === 1 ? "next victory" : "within " + wins + " wins")
  );
}
export const potency = {
  signet: [65, 100],
  coalheart: [8, 12],
  reliquary: [6, 10],
  ashes: [130, 180],
  rimewall: [10, 16],
  vesper: [9, 14],
  thornwake: [50, 85],
  sunderspark: [12, 20],
} as const;
export const kingAwake = (g: Gear) => g.treasure === "ashes" && g.plus === 16;
export function signature(g: Gear) {
  if (!g.treasure) return "";
  const [min, max] = potency[g.treasure];
  const n = g.roll ?? min;
  return (
    {
      ashes: `Your kills against burning enemies explode for 30% of the fallen enemy’s max HP against the two nearest foes. Blast kills chain. ${kingAwake(g) ? "Awakened" : "At +16"} · Every fifth blast calls a spectral knight to strike twice for ${n}% ATK per strike.`,
      rimewall: `Start battle with a Shield worth ${n}% of max HP for two turns. Prevent the first Freeze on a teammate or yourself each round and shield them for ${n}% of their max HP.`,
      vesper: `Heal yourself 30% less. Each healing skill that restores HP also shields your most wounded teammate for ${n}% of their max HP for one turn.`,
      thornwake: `Your first surviving target each turn has a ${n}% chance to suffer Poison before resistance. Killing a poisoned foe with a direct hit passes up to three stacks to the healthiest survivor.`,
      sunderspark: `Direct attacks deal ${n}% more damage to a burning or poisoned target. Both effects together double that bonus.`,
      signet: `First critical hit each turn has a ${n}% chance to inflict Burn before resistance. Apply two stacks to an unburned foe if a teammate carries Coalheart. Only your strongest Signet applies.`,
      coalheart: `Spend one Burn on your first hit against a burning foe each turn for a shield worth ${n}% of max HP until your next turn ends.`,
      reliquary: `When an ally spends Burn, heal the most wounded ally for ${n}% of their max HP once per round. Only the strongest living wearer triggers.`,
    }[g.treasure] + ` Roll · ${n}% (${min}–${max}%).`
  );
}
export function makeTreasure(
  key: TreasureKey,
  tier: number,
  random = Math.random,
): Gear {
  const arm = relicArms[key],
    ring = key === "signet";
  const [lo, hi] = potency[key];
  const item: Gear = {
    id: crypto.randomUUID(),
    owner: null,
    slot: arm ? weaponSlot : ring ? 7 : 9,
    set: arm?.set ?? -1,
    rank: key === "ashes" ? 4 : arm ? 3 : 2,
    plus: 0,
    tier,
    treasure: key,
    roll: lo + Math.floor(random() * (hi - lo + 1)),
    main: arm?.main ?? (ring ? 4 : 2),
    subs: [],
    ...(arm ? { weapon: arm.weapon } : {}),
  };
  for (let i = 0; i < item.rank; i++) rollSub(item, random);
  return item;
}
export function awardHoard(
  s: Save,
  hard: boolean,
  random = Math.random,
  hall = -1,
  tier = hard ? 4 : 3,
) {
  const before = trackFor(s, hall) ?? { wins: 0, misses: 0 };
  const guaranteed = guaranteedTreasure(s, hall);
  const won = guaranteed !== undefined || random() < hoardChance(hard, hall);
  storeTrack(s, hall, {
    ...before,
    wins: before.wins + 1,
    misses: won ? 0 : before.misses + 1,
  });
  if (!won) return;
  const bonus = makeTreasure(guaranteed ?? nextTreasure(s, hall), tier, random);
  s.gear.unshift(bonus);
  return bonus.id;
}

import { type Corruption, mainScale, extraStats } from "./antiquity";
import { type Affix, rollAffixes } from "./affixes";
export type Gear = {
  rune?: import("./runework").Rune;
  affixes?: Affix[];
  quality?: number;
  ancient?: true;
  corruption?: Corruption;
  awakening?: number;
  jewel?: Casting;
  treasure?: TreasureKey;
  regalia?:
    | import("./kingdom/heirlooms").Heirloom[0]
    | import("./kingdom/lostBanners").Trophy
    | "Meridian"
    | "Nightglass"
    | "Crown of Cinders"
    | "Fell Standard";
  roll?: number;
  locked?: boolean;
  inscription?: import("./kingdom/treasure").Inscription;
  weapon?: Weapon;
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
// Pre-type weapons retain their wearer. Old spares bind on first equip.
export const weaponOf = (g: Gear) =>
  g.slot === weaponSlot
    ? (g.weapon ?? (g.owner === null ? undefined : weaponFor(g.owner)))
    : undefined;
export const gearName = (g: Gear) => {
  if (g.regalia) return g.regalia;
  if (g.jewel) return castings[g.jewel].name;
  if (g.treasure) return treasureNames[g.treasure];
  const w = weaponOf(g);
  return w
    ? weaponNames[w]
    : g.slot === weaponSlot
      ? "Unbound weapon"
      : slots[g.slot];
};
export function canEquip(g: Gear, id: number) {
  const w = weaponOf(g);
  return (
    g.slot !== weaponSlot || (!!weaponFor(id) && (!w || w === weaponFor(id)))
  );
}
export const oathForms = {
  7: {
    name: "Legion Commander",
    rank: 4,
    effect: "immortal",
    turns: 1,
    description:
      "Returns from the tomb. Cannot fall below 1 HP on the first turn.",
  },
  48: {
    name: "Pit Marshal",
    rank: 4,
    effect: "counter",
    turns: 3,
    description: "Retaliates against direct attacks for three turns.",
  },
  10: {
    name: "Sun Sovereign",
    rank: 5,
    effect: "haste",
    turns: 2,
    description: "The whole company gains 30% Speed for two turns.",
  },
} as const;
export type OathId = keyof typeof oathForms;
export function oath(s: Save, id: number) {
  return s.oaths?.includes(id as OathId) ? oathForms[id as OathId] : undefined;
}
export type Save = {
  // Still owned for recruitment and saved builds, away from field command.
  away?: number[];
  adventurePlan?: {
    team: number[];
    slots: number[];
    engine: "Ram" | "Catapult";
  };
  runeBook?: import("./runework").Pattern[];
  builds?: import("./builds").Builds;
  oaths?: OathId[];
  goldsmith?: GoldsmithTrack;
  hoard?: HoardTrack;
  vaults?: Partial<Record<number, HoardTrack>>;
  kingdom?: boolean;
  // Opt in at world creation. Saves without this key keep their level table.
  xpCurve?: "ironhold";
  service?: Record<number, { wins: number; path?: 0 | 1 }>;
  version: 1;
  gold: number;
  shards: number;
  cleared: number; // The original field always tracks Normal.
  difficulty?: number;
  // Preserve difficulty gates already earned before chapters IV to VI.
  legacyUnlock?: number;
  tower?: number;
  dragon?: number;
  hardTower?: number;
  hardDragon?: number;
  towerHard?: boolean;
  dragonHard?: boolean;
  hardCleared?: number;
  nightmareCleared?: number;
  trainingXp?: number;
  team: number[];
  roster: number[];
  xp: number[];
  // Preserve the integer XP field in version 1 saves. Each remainder is 0–9.
  xpTenths?: number[];
  ore?: number;
  loadouts?: Record<number, Record<string, string[]>>;
  depths?: number[];
  expeditions?: number;
  run?: import("./expedition").Run;
  mastery?: Record<number, number[]>;
  gear: Gear[];
  epic: number;
  legend: number;
  mythical?: number;
};
export function bindWornWeapons(s: Save): Save {
  if (
    !s.gear.some((g) => g.slot === weaponSlot && !g.weapon && g.owner !== null)
  )
    return s;
  return {
    ...s,
    gear: s.gear.map((g) =>
      g.slot === weaponSlot && !g.weapon && g.owner !== null
        ? { ...g, weapon: weaponFor(g.owner) }
        : g,
    ),
  };
}
// Older saves can have four starters and no reserve to pick from.
export function withReserves(initial: Save): Save {
  const save = bindWornWeapons(initial);
  if (save.roster.length > 4) return save;
  const reserves = [4, 5, 0, 1, 2, 3]
    .filter((id) => !save.roster.includes(id))
    .slice(0, 2);
  const xp = save.xp.slice();
  for (const id of reserves) xp[id] = Math.max(xp[id], save.cleared * 100);
  return { ...save, roster: [...save.roster, ...reserves], xp };
}
export function expandSave(s: Save): Save {
  if (s.xp.length !== 12 && s.xp.length !== 18) return s;
  const legacyUnlock = s.cleared === 15 ? (s.hardCleared === 15 ? 2 : 1) : 0;
  const pad = (xs: number[]) => [...xs, ...Array(xpSlots - xs.length).fill(0)];
  return {
    ...s,
    legacyUnlock,
    xp: pad(s.xp),
    xpTenths: s.xpTenths && pad(s.xpTenths),
  };
}
export function fresh(): Save {
  return {
    version: 1,
    gold: 1500,
    shards: 1200,
    cleared: 0,
    tower: 0,
    dragon: 0,
    difficulty: 0,
    hardCleared: 0,
    nightmareCleared: 0,
    trainingXp: 0,
    team: [0, 1, 2, 3],
    roster: [0, 1, 2, 3, 4, 5],
    xp: Array(xpSlots).fill(0),
    mythical: 0,
    gear: [],
    epic: 0,
    legend: 0,
  };
}
// The first six promotions still cost 100 XP. After that each promotion
// costs eight more than the last. Store actual XP, including for recruits.
export function xpAtLevel(save: Save, level: number) {
  const extra = save.xpCurve === "ironhold" ? Math.max(0, level - 7) : 0;
  return (level - 1) * xpPerLevel + (8 * extra * (extra + 1)) / 2;
}
function levelForXp(save: Save, xp: number) {
  let low = 1,
    high = Math.min(maxLevel, 1 + Math.floor(xp / xpPerLevel));
  if (!save.xpCurve || high <= 7) return high;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (xpAtLevel(save, mid) <= xp) low = mid;
    else high = mid - 1;
  }
  return low;
}
export const knightLevel = (save: Save, id: number) =>
  levelForXp(save, save.xp[id] ?? 0);
export const highestLevelFirst = (save: Save) => (a: number, b: number) =>
  knightLevel(save, b) - knightLevel(save, a);
export const duplicateXp = (id: number) => xpPerLevel * (ranks[id] + 1);
export function trainingQuote(save: Save, id: number, max = false) {
  const current = knightLevel(save, id);
  const balance = save.trainingXp ?? 0;
  const target = max
    ? levelForXp(save, save.xp[id] + balance)
    : Math.min(maxLevel, current + 1);
  const cost = target > current ? xpAtLevel(save, target) - save.xp[id] : 0;
  return {
    target,
    cost,
    enabled: save.roster.includes(id) && cost > 0 && cost <= balance,
  };
}
export function train(save: Save, id: number, max = false) {
  const { cost, enabled } = trainingQuote(save, id, max);
  if (!enabled) return;
  save.trainingXp = (save.trainingXp ?? 0) - cost;
  save.xp[id] += cost;
  if (save.xpTenths && knightLevel(save, id) === maxLevel)
    save.xpTenths[id] = 0;
}
const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
export function summon(save: Save, count: number) {
  if (save.shards < count * 100 || ![1, 10].includes(count)) return [];
  const draws: { id: number; duplicate: boolean }[] = [];
  for (let i = 0; i < count; i++) {
    save.shards -= 100;
    const roll = Math.random();
    save.mythical = (save.mythical ?? 0) + 1;
    save.legend++;
    const limits = guarantees(save);
    const promised =
      save.legend >= limits.legend || save.epic >= limits.epic - 1;
    const rank =
      save.mythical >= mythicalGuarantee || roll < 0.0001
        ? 5
        : save.legend >= limits.legend || roll < 0.0101
          ? 4
          : save.epic >= limits.epic - 1 || roll < 0.0501
            ? 3
            : roll < 0.2501
              ? 2
              : roll < 0.6001
                ? 1
                : 0;
    if (rank === 5) save.mythical = 0;
    if (rank >= 4) save.legend = 0;
    save.epic = rank >= 3 ? 0 : save.epic + 1;
    const pool = heroes.filter((id) => ranks[id] === rank);
    const missing =
      save.kingdom && promised
        ? pool.filter((id) => !save.roster.includes(id))
        : [];
    const id = pick(missing.length ? missing : pool);
    const duplicate = save.roster.includes(id);
    if (duplicate) {
      save.trainingXp = (save.trainingXp ?? 0) + duplicateXp(id);
    } else {
      // Older local slots have only twelve XP columns. Fill the intervening
      // slots so JSON round trips never introduce nulls into either array.
      while (save.xp.length <= id) save.xp.push(0);
      if (save.xpTenths)
        while (save.xpTenths.length <= id) save.xpTenths.push(0);
      save.roster.push(id);
      save.xp[id] = xpAtLevel(save, Math.min(maxLevel, totalCleared(save) + 1));
    }
    draws.push({ id, duplicate });
  }
  return draws;
}
export function mainValue(item: Gear) {
  return (
    Math.round(
      (item.tier + 1) *
        (isJewel(item) ? 0.4 : 1) *
        (1 + item.plus / 5) *
        mainScale(item) *
        (item.main === 5 ? 1.6 : item.main === 3 ? 0.6 : 1) *
        10,
    ) / 10
  );
}
function rollSub(item: Gear, random = Math.random) {
  const options = stats
    .map((_, i) => i)
    .filter((i) => i !== item.main && !item.subs.some(([k]) => k === i));
  if (item.subs.length < 4)
    item.subs.push([options[Math.floor(random() * options.length)], 0]);
  const sub =
    item.subs.length === 4 && item.plus > 0 && item.rank + item.plus / 4 > 4
      ? item.subs[Math.floor(random() * item.subs.length)]
      : item.subs.at(-1)!;
  sub[1] += Math.ceil(
    (item.tier + 1) * (isJewel(item) ? 0.35 : 1) * (0.35 + random() * 0.65),
  );
}
export function drop(s: number, hard = false, weapon?: Weapon): Gear {
  const slot = weapon ? weaponSlot : pick([0, 1, 2, 3, 4, 5, 6]);
  const odds = lootTable(s, hard);
  const rank = weightedIndex(odds.rarities);
  const tier = weightedIndex(odds.tiers) + 1;
  return rollEquipment(slot, pick(pool(s)), tier, rank, weapon);
}
function gearBase(
  slot: number,
  set: number,
  tier: number,
  rank: number,
  weapon?: Weapon,
) {
  const item: Gear = {
    ...(slot === weaponSlot
      ? { weapon: weapon ?? pick(obtainableWeapons) }
      : {}),
    slot,
    set,
    tier,
    rank,
    plus: 0,
    id: crypto.randomUUID(),
    main: pick(mains[slot]),
    subs: [],
    owner: null,
  };
  return item;
}
// Named trophies and historical templates keep their original four-stat rules.
export function makeGear(...args: Parameters<typeof gearBase>) {
  const item = gearBase(...args);
  for (let i = 0; i < Math.min(4, item.rank); i++) rollSub(item);
  return item;
}
export function rollEquipment(...args: Parameters<typeof gearBase>) {
  if (args[3] < 2) return makeGear(...args);
  const item = gearBase(...args);
  rollAffixes(item);
  return item;
}
export const cost = (item: Gear) => 50 * (item.plus + 1);
export function enhance(save: Save, item: Gear) {
  if (item.corruption || item.plus >= 16 || save.gold < cost(item)) return;
  save.gold -= cost(item);
  item.plus++;
  if (item.plus % 4 === 0) {
    if (item.jewel) for (const cut of item.subs) cut[1]++;
    else if (item.affixes) {
      const index = Math.floor(Math.random() * item.affixes.length);
      item.affixes[index].boosts++;
      item.subs[index][1]++;
    } else rollSub(item);
  }
}
export function ringSeat(save: Save, id: number, g: Gear, choice?: number) {
  if (!isRing(g.slot)) return g.slot;
  if (choice !== undefined && isRing(choice)) return choice;
  const free = (n: number) =>
    !save.gear.some((t) => t !== g && t.owner === id && t.slot === n);
  return free(g.slot) ? g.slot : (ringSlots.find(free) ?? g.slot);
}
export function equip(
  save: Save,
  item: Gear,
  id: number | null,
  seat?: number,
) {
  if (
    id !== null &&
    (save.away?.includes(id) ||
      !save.roster.includes(id) ||
      !canEquip(item, id))
  )
    return;
  const holder = item.owner ?? id;
  if (item.slot === weaponSlot && holder !== null)
    item.weapon ??= weaponFor(holder);
  if (id !== null) {
    item.slot = ringSeat(save, id, item, seat);
    for (const g of save.gear)
      if (g !== item && g.owner === id && g.slot === item.slot)
        equip(save, g, null);
  }
  item.owner = id;
}
export function awardPartyXp(save: Save, xp: number) {
  const cap = xpAtLevel(save, maxLevel);
  return save.team.map((id) => {
    if (save.xp[id] >= cap) return 0;
    const remainder = save.xpTenths?.[id] ?? 0;
    const gained = Math.min(
      Math.round(xp * 10),
      (cap - save.xp[id]) * 10 - remainder,
    );
    const total = remainder + gained;
    save.xp[id] += Math.floor(total / 10);
    if (save.xpTenths || total % 10)
      (save.xpTenths ??= Array(save.xp.length).fill(0))[id] = total % 10;
    return gained / 10;
  });
}
export function reward(save: Save, s: number) {
  const d = save.difficulty ?? 0;
  if (!unlocked(save, d) || s > cleared(save) || !stages[s])
    throw Error("Stage unavailable");
  const first = s === cleared(save);
  const { gold, xp } = bounty(s, first, d);
  save.gold += gold;

  const earned = awardPartyXp(save, xp);
  if (first) {
    if (d === 0) save.cleared = s + 1;
    else if (d === 1) save.hardCleared = s + 1;
    else save.nightmareCleared = s + 1;
  }

  return earned;
}
export function attributes(save: Save, id: number) {
  const items = save.gear.filter((g) => g.owner === id);
  const bonuses = stats.map(
    (_, i) =>
      Math.floor(items.filter((g) => g.set === i).length / 2) *
      (setBonus[i] ?? 0),
  );
  for (const g of items) {
    bonuses[g.main] += mainValue(g);
    for (const [k, v] of g.subs) bonuses[k] += v;
    if (g.ancient || g.corruption)
      for (const [k, v] of extraStats(g)) bonuses[k] += v;
  }
  masteryBonus(save, id, bonuses);
  const scale =
    1 +
    (knightLevel(save, id) - 1) * 0.095 +
    (oath(save, id)?.rank ?? ranks[id]) * 0.065;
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
    ...affinity(id, knightLevel(save, id), bonuses[6], bonuses[7]),
  };
}

export function affinity(
  id: number,
  level: number,
  bonusAcc = 0,
  bonusRes = 0,
) {
  const base = 20 + Math.min(level, maxLevel) + 2 * Math.max(0, ranks[id]);
  const role = roles[id];
  return {
    accuracy:
      base +
      (role === "Ranger"
        ? 9
        : role === "Reaver"
          ? 5
          : role === "Mage"
            ? 11
            : role === "Wyvern"
              ? 6
              : role === "Dragon"
                ? 30
                : 0) +
      bonusAcc,
    resistance:
      base + (role === "Guardian" ? 10 : role === "Cleric" ? 7 : 0) + bonusRes,
  };
}
