import {
  type Save,
  cleared,
  awardPartyXp,
  campaignXp,
  stages,
  level,
  enemies,
  reward,
  drop,
} from "./game";

export type Mode = "Campaign" | "Tower" | "Dragon";
// Alternate pressure on the party with ranged, cleave and taunt lineups.
const towerParties = [
  [12, 13, 13, 12],
  [12, 14, 13, 12],
  [13, 13, 14, 12],
  [12, 12, 13, 12],
  [14, 13, 12, 14],
  [13, 12, 13, 13],
];
export const limit = (mode: Mode) => (mode === "Tower" ? 100 : stages.length);
export function progress(save: Save, mode: Mode) {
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
  if (mode === "Dragon")
    return {
      title: "Ashwing · Hunt " + (s + 1),
      chapter: 1,
      foes: [16],
      lv: 1 + 3 * s,
      boss: true,
    };
  if (mode === "Tower") {
    const boss = s % 10 === 9;
    return {
      title: "Floor " + (s + 1),
      chapter: 2,
      foes: boss ? enemies(4) : towerParties[s % towerParties.length],
      lv: 1 + Math.floor((s * 44) / 99),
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
export function gems(s: number, first: boolean) {
  const boss = s % 10 === 9;
  return first ? (boss ? 300 : 100) : boss ? 20 : 10;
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
  if (mode === "Campaign") return reward(save, s);
  if (mode === "Tower") {
    save.shards += gems(s, first);
    if (first) save.tower = s + 1;
  } else {
    save.gear.unshift(drop(s));
    if (first) save.dragon = s + 1;
  }
  return awardPartyXp(save, battleXp(mode, encounter(save, mode, s).lv, first));
}
