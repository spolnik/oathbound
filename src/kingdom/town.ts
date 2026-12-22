import { academies, academyId, districtCost, districtText } from "./academy";
import type { Lord } from "./world";

// IDs 0–8 and the keep project ID are stored in campaign saves.
export const buildings = [
  ["Town hall", "+90 gold each day", 220, 4, 3, 2],
  ["Hall of Vows", "+100 gems every week", 280, 5, 6, 3],
  ["Barracks", "+30 training XP each day", 240, 6, 3, 2],
  ["Blacksmith", "+4 ore each day", 270, 4, 6, 2],
  ["Academy", "+10% army attack", 500, 7, 9, 4],
  ["Infirmary", "Wounds heal one day sooner", 190, 5, 4, 2],
  ["Ramparts", "+25% HP defending the capital", 320, 3, 8, 3],
  ["Watchtower", "Scout one road farther", 150, 4, 4, 1],
  ["Stables", "+125 movement every day", 380, 9, 4, 3],
] as const;

import { keepTier, buildingLevel, keepId } from "./buildingLevel";
export { keepTier, buildingLevel, keepId };
export const tierNames = [
  "",
  "Timber keep",
  "Reinforced keep",
  "Stone citadel",
];
export const tiers = ["", "I", "II", "III"];
export const finishedAtTier = (p: Lord) =>
  buildings.filter((_, id) => buildingLevel(p, id) >= keepTier(p)).length;

export function keepPlan(p: Lord) {
  const tier = keepTier(p);
  const required =
    p.grand && tier < 3 ? (tier === 1 ? 5 : 6) : buildings.length;
  const proven =
    !p.grand ||
    tier !== 2 ||
    p.seals.length > 0 ||
    p.wins >= 10 ||
    Object.keys(p.branches ?? {}).length > 0;
  return { required, proven, ready: finishedAtTier(p) >= required && proven };
}
const scoutTiles = [21, 30, 34, 38],
  stablePoints = [0, 125, 175, 225],
  attackPercent = [0, 10, 15, 20],
  defensePercent = [0, 25, 35, 45];
export const yields = { gold: 90, gems: 100, xp: 30, ore: 4 };
export const sightRadius = (p: Lord) => scoutTiles[buildingLevel(p, 7)];
export const recoverDays = (p: Lord) => [3, 2, 1, 1][buildingLevel(p, 5)];
export const injuryPenalty = (p: Lord, defeat = false) =>
  buildingLevel(p, 5) === 3 ? 10 : defeat ? 50 : 30;
export const extraMovement = (p: Lord) => stablePoints[buildingLevel(p, 8)];
export const attackBonus = (p: Lord) => attackPercent[buildingLevel(p, 4)];
export const wallBonus = (p: Lord) => defensePercent[buildingLevel(p, 6)];

export function project(p: Lord, id: number) {
  const level = buildingLevel(p, id);
  if (id === academyId && p.work?.district && p.society) {
    const path = p.work.district,
      house = p.society.house;
    return {
      ...districtCost,
      name: academies[house][path].name,
      benefit: districtText(house, path, level),
      target: level,
      level,
      available: false,
    };
  }
  const castle = id === keepId;
  const max = castle ? 3 : keepTier(p);
  const target = Math.min(max, level + 1);
  const available = level < max && (!castle || keepPlan(p).ready);
  if (castle) {
    const [gold, wood, stone, time] =
      target === 2 ? [780, 13, 12, 5] : [1450, 16, 22, 7];
    return {
      name: tierNames[target],
      level,
      target,
      available,
      gold,
      wood,
      stone,
      time,
      benefit:
        "Unlock tier " + tiers[target] + " upgrades for all nine buildings.",
    };
  }
  return { ...buildingPlan(id, target), level, available };
}
// The workshop can show future tiers even when the keep hasn’t unlocked them.
export function buildingPlan(id: number, target: number) {
  const [name, , base, wood, stone, time] = buildings[id];
  const benefit = buildingBenefit(id, target);
  return {
    name,
    target,
    benefit,
    gold: Math.round(base * (1 + 0.5 * (target - 1))),
    wood: wood + 2 * (target - 1),
    stone: stone + 3 * (target - 1),
    time,
  };
}
export function buildingBenefit(id: number, target: number) {
  return [
    "+" + yields.gold * target + " gold each day",
    "+" +
      yields.gems * target +
      " gems every week · " +
      ["", "Rare", "Epic", "Legendary"][target] +
      " faction recruit in Summon",
    "+" + yields.xp * target + " training XP each day",
    "+" + yields.ore * target + " ore each day",
    "+" + attackPercent[target] + "% army attack",
    [
      "",
      "Wounds heal one day sooner",
      "Wounds heal in one day",
      "One day to heal · only 10% HP lost while wounded",
    ][target],
    "+" + defensePercent[target] + "% HP defending the capital",
    "Scout " + scoutTiles[target] + " tiles away",
    "+" + stablePoints[target] + " movement each day",
  ][id];
}
export function canBuild(p: Lord, id: number) {
  if (
    p.work ||
    !Number.isInteger(id) ||
    id < 0 ||
    (id !== keepId && id >= buildings.length)
  )
    return false;
  const q = project(p, id);
  return (
    q.available &&
    p.save.gold >= q.gold &&
    p.wood >= q.wood &&
    p.stone >= q.stone
  );
}
