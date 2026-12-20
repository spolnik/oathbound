import { roles, type Save } from "../game";
import type { Effect } from "../status";
export const pathsByRole: Record<
  string,
  readonly [string, string, Effect | null][]
> = {
  Guardian: [
    [
      "Gatekeeper",
      "Reduce strike damage to the ally directly behind you by another 15%.",
      null,
    ],
    ["Avenger", "Counter direct hits for 65% ATK.", "counter"],
  ],
  Reaver: [
    ["Berserker", "Open with 20% more attack.", "might"],
    ["Deathless", "Survive lethal attacks at 1 HP.", "immortal"],
  ],
  Ranger: [
    ["Deadeye", "Open with 25 extra points of critical chance.", "crit"],
    ["Outrider", "Open with 30% more speed.", "haste"],
  ],
  Cleric: [
    [
      "Hospitaller",
      "Give the most fragile ally a shield worth 15% of their max HP.",
      "shield",
    ],
    ["Exorcist", "Open with 25 extra Accuracy.", "focus"],
  ],
};
export const school = (id: number) => pathsByRole[roles[id]];
export function promotion(s: Save, id: number) {
  const service = s.service?.[id];
  if (!service || service.path === undefined || service.wins < 2) return;
  const [name, description, effect] = school(id)[service.path];
  const turns = effect === "immortal" ? 1 : service.wins >= 7 ? 3 : 2;
  return { name, effect, description, turns };
}
export function promote(s: Save, id: number, path: 0 | 1) {
  const record = s.service?.[id];
  if (
    !s.roster.includes(id) ||
    !school(id)?.[path] ||
    !record ||
    record.wins < 2 ||
    record.path === path
  )
    return;
  if (record.path !== undefined) {
    if (s.gold < 250) return;
    s.gold -= 250;
  }
  record.path = path;
}
