import { knightLevel, type Save } from "./game";
export const paths = ["Offense", "Defense", "Support"];
export const talents = [
  [
    ["Keen edge", "+8% attack", 1, 8],
    ["Deadeye", "+10 crit chance", 4, 10],
    ["Execution", "+32 crit damage", 5, 32],
  ],
  [
    ["Iron skin", "+12% defense", 0, 12],
    ["Bulwark", "+12% health", 2, 12],
    ["Indomitable", "+30 resistance", 7, 30],
  ],
  [
    ["True sight", "+14 accuracy", 6, 14],
    ["Initiative", "+8% speed", 3, 8],
    ["Sanctuary", "Open with a 15% shield", -1, 0],
  ],
] as const;
export const masteryPoints = (s: Save, id: number) =>
  1 + Math.floor(knightLevel(s, id) / 6);
export const investment = (s: Save, id: number) => s.mastery?.[id] ?? [0, 0, 0];
export const availablePoints = (s: Save, id: number) =>
  masteryPoints(s, id) - investment(s, id).reduce((a, b) => a + b, 0);
export function learn(s: Save, id: number, path: number) {
  if (
    !s.roster.includes(id) ||
    availablePoints(s, id) < 1 ||
    !talents[path]?.[investment(s, id)[path]]
  )
    return;
  const levels = investment(s, id).slice();
  levels[path]++;
  (s.mastery ??= {})[id] = levels;
}
export function masteryBonus(s: Save, id: number, bonuses: number[]) {
  investment(s, id).forEach((n, i) =>
    talents[i].slice(0, n).forEach(([, , stat, value]) => {
      if (stat >= 0) bonuses[stat] += value;
    }),
  );
}
