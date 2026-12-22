import { learnPattern, hallPattern } from "./runework";
import { rollAncient } from "./antiquity";
import { temperHeirlooms } from "./awakening";
import { bossGem } from "./builds";
import { awardJewel } from "./gems";
import { awardHoard, relicTier } from "./game";
import {
  type Save,
  realmUnits,
  house,
  malrec,
  mages,
  wyvern,
  flamus,
  cleared,
  awardPartyXp,
  campaignXp,
  stages,
  level,
  enemies,
  reward,
  drop,
} from "./game";

import { runLevel } from "./expedition";
export const dungeons = ["Cathedral", "Necropolis", "Forge"] as const;
export const halls = ["Frozen Cathedral", "Necropolis", "Ancient Forge"];
export type Dungeon = (typeof dungeons)[number];
export type Mode = "Campaign" | "Tower" | "Dragon" | Dungeon | "Expedition";
export const dungeon = (mode: Mode) => dungeons.indexOf(mode as Dungeon);
export const spoils = [
  [7, 8, 9, 10],
  [11, 12, 13, 6],
  [14, 15, 16, 17],
];
// Stage is zero-based. Only the last two Classic depths change their boss rules.
export function depthRules(mode: Mode, stage: number) {
  const deep = stage === 9 ? 2 : stage === 8 ? 1 : 0;
  const frostbite = mode === "Cathedral" && deep ? 2 + deep * 2 : 0;
  const extra = mode === "Forge" ? deep : 0;
  return { frostbite, vent: 8 + extra, hotVent: 10 + extra };
}
export function dungeonOre(mode: Mode, stage: number) {
  return (mode === "Forge" ? 5 : 1) + Math.floor(stage / 3);
}
// Alternate pressure on the party with ranged, cleave and taunt lineups.
const towerParties = [
  [12, 13, 13, 12],
  [12, 14, 13, 12],
  [13, 13, 14, 12],
  [12, 12, 13, 12],
  [14, 13, 12, 14],
  [13, 12, 13, 13],
];
// Opponents borrow a knight's model and kit, never the player's equipment.
const challengers = [4, 5, 1, 2, 0, 3, 6, 7, 8, 9, 10, 11, flamus];
const visitors = realmUnits.filter((u) => u.hero);
const guards = realmUnits.filter((u) => !u.hero && u.rank < 5);
function towerFoes(s: number) {
  const band = Math.floor(s / 10);
  if (s >= 20 && s < 80 && s % 2 === 0) {
    const index = (s - 20) / 2;
    const visitor = visitors[index];
    const allies = guards.filter((u) => house[u.id] === house[visitor.id]);
    return [14, visitor.id, 13, allies[index % allies.length].id];
  }
  const hero =
    challengers[(band + (s % 10)) % Math.min(challengers.length, 4 + band)];
  if (s % 10 === 9) return [wyvern, mages[band % mages.length], wyvern];
  if (s % 10 === 7 && band >= 2) return [14, hero, 13, malrec];
  const party = towerParties[s % towerParties.length].slice();
  party[1] = hero;
  if (band >= 3 && s % 3 === 0)
    party[3] = challengers[(challengers.indexOf(hero) + 2) % (band + 4)];
  return party;
}
export const limit = (mode: Mode) =>
  dungeon(mode) >= 0
    ? 10
    : mode === "Expedition"
      ? 3
      : mode === "Tower"
        ? 100
        : mode === "Dragon"
          ? 15
          : stages.length;
export function hardUnlocked(save: Save, mode: Mode) {
  return mode === "Dragon"
    ? save.dragon === limit(mode)
    : mode === "Tower" && save.tower === limit(mode);
}
export function hardTrial(save: Save, mode: Mode) {
  return (
    hardUnlocked(save, mode) &&
    !!(mode === "Dragon" ? save.dragonHard : save.towerHard)
  );
}
export function chooseTrial(save: Save, mode: Mode, hard: boolean) {
  if (
    (mode !== "Dragon" && mode !== "Tower") ||
    (hard && !hardUnlocked(save, mode))
  )
    throw Error("Difficulty locked");
  if (mode === "Dragon") save.dragonHard = hard;
  else save.towerHard = hard;
}
export function progress(save: Save, mode: Mode) {
  if (dungeon(mode) >= 0) return save.depths?.[dungeon(mode)] ?? 0;
  if (mode === "Expedition") return 0;
  if (hardTrial(save, mode))
    return (mode === "Tower" ? save.hardTower : save.hardDragon) ?? 0;
  return mode === "Tower"
    ? (save.tower ?? 0)
    : mode === "Dragon"
      ? (save.dragon ?? 0)
      : cleared(save);
}
export const frontier = (save: Save, mode: Mode) =>
  Math.min(progress(save, mode), limit(mode) - 1);
export function encounter(save: Save, mode: Mode, s: number) {
  if (!Number.isInteger(s) || s < 0 || s >= limit(mode))
    throw Error("Unknown encounter");
  const hard = hardTrial(save, mode);
  const h = dungeon(mode);
  if (h >= 0)
    return {
      title: halls[h] + " · Depth " + (s + 1),
      chapter: h + 6,
      foes: h === 1 ? [66, 14, 12] : [65 + h],
      // The crypt keeps two extra defenders and revives one in phase two.
      lv: [3, 7, 11, 15, 19, 24, 31, 40, h === 1 ? 50 : 54, h === 1 ? 57 : 60][
        s
      ],
      boss: true,
    };
  if (mode === "Expedition") {
    const r = save.run,
      n = r?.map[r.floor][s];
    return {
      title:
        r && n
          ? "Crossing " + (r.floor + 1) + " · " + n.kind
          : "Eternal Expedition",
      chapter: 9,
      foes: n?.foes ?? [],
      lv: r ? runLevel(r) : 1,
      boss: n?.kind === "Boss",
    };
  }
  if (mode === "Dragon")
    return {
      title: (hard ? "Black Ashwing" : "Ashwing") + " · Hunt " + (s + 1),
      chapter: 1,
      foes: [16],
      lv: hard ? 44 + s * 2 : 1 + 3 * s,
      boss: true,
    };
  if (mode === "Tower") {
    const boss = s % 10 === 9;
    const foes = towerFoes(s);
    if (hard) {
      if (boss) foes.push(challengers[Math.floor(s / 10)]);
      const reinforcements = [...visitors, ...guards].filter(
        (u) => !foes.includes(u.id),
      );
      foes.push(reinforcements[(s * 7) % reinforcements.length].id);
      foes.push(
        boss
          ? [51, 55, 59][Math.floor(s / 10) % 3]
          : reinforcements[(s * 7 + 11) % reinforcements.length].id,
      );
    }
    return {
      title: "Floor " + (s + 1),
      chapter: 2,
      foes,
      lv: hard ? 35 + Math.floor((s * 20) / 99) : 1 + Math.floor((s * 44) / 99),
      boss,
    };
  }
  return {
    title: stages[s],
    chapter: Math.floor(s / 5),
    foes: enemies(s),
    lv: level(s, save.difficulty),
    boss: s % 5 === 4,
  };
}
export function gems(s: number, first: boolean, hard = false) {
  const boss = s % 10 === 9;
  if (boss && first) return 500;
  return (hard ? 1.5 : 1) * (first ? 100 : boss ? 20 : 10);
}
export const battleXp = (mode: Mode, lv: number, first: boolean) =>
  campaignXp(lv, first) / (mode === "Campaign" ? 1 : 10);
export function victory(save: Save, mode: Mode, s: number) {
  const first = s === progress(save, mode);
  if (
    !Number.isInteger(s) ||
    s < 0 ||
    s >= limit(mode) ||
    s > progress(save, mode)
  )
    throw Error("Stage unavailable");
  if (mode === "Expedition") throw Error("Expeditions resolve on the route");
  temperHeirlooms(save, save.team);
  if (mode === "Campaign") {
    const earned = reward(save, s);
    learnPattern(save, "wind");
    if (s >= 4) learnPattern(save, "thorn");
    return earned;
  }
  const hard = hardTrial(save, mode);
  if (mode === "Tower") {
    save.shards += gems(s, first, hard);
    if (first) save[hard ? "hardTower" : "tower"] = s + 1;
  } else if (dungeon(mode) >= 0) {
    const h = dungeon(mode);
    learnPattern(save, hallPattern[h]);
    const item = drop(s >= 7 ? (s - 7) * 7 : s * 2, s >= 7);
    item.set = spoils[h][Math.floor(Math.random() * 4)];
    awardJewel(
      save,
      relicTier(s),
      awardHoard(save, s >= 7, Math.random, h, relicTier(s)),
    );
    rollAncient(item, s >= 7);
    save.gear.unshift(item);
    save.ore = (save.ore ?? 0) + dungeonOre(mode, s);
    bossGem(save, h);
    if (first) (save.depths ??= [0, 0, 0])[h] = s + 1;
  } else {
    learnPattern(save, "ember");
    const normal = drop(s, hard);
    awardJewel(save, hard ? 4 : 3, awardHoard(save, hard));
    rollAncient(normal, hard);
    save.gear.unshift(normal);
    save.ore = (save.ore ?? 0) + dungeonOre(mode, s);
    bossGem(save, -1);
    if (first) save[hard ? "hardDragon" : "dragon"] = s + 1;
  }
  return awardPartyXp(save, battleXp(mode, encounter(save, mode, s).lv, first));
}
