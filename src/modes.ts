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
  mode === "Tower" ? 100 : mode === "Dragon" ? 15 : stages.length;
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
  if (mode === "Campaign" || (hard && !hardUnlocked(save, mode)))
    throw Error("Difficulty locked");
  if (mode === "Dragon") save.dragonHard = hard;
  else save.towerHard = hard;
}
export function progress(save: Save, mode: Mode) {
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
  if (mode === "Campaign") return reward(save, s);
  const hard = hardTrial(save, mode);
  if (mode === "Tower") {
    save.shards += gems(s, first, hard);
    if (first) save[hard ? "hardTower" : "tower"] = s + 1;
  } else {
    save.gear.unshift(drop(s, hard));
    if (first) save[hard ? "hardDragon" : "dragon"] = s + 1;
  }
  return awardPartyXp(save, battleXp(mode, encounter(save, mode, s).lv, first));
}
