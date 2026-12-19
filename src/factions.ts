import { house, mages, wyvern } from "./game";

// Human houses are allegiances. Chapter numbers are independent of stored IDs.
const monsters = new Set([14, 15, 16, wyvern, 65, 66, 67]);
export function faction(id: number) {
  if (mages.includes(id)) return 6;
  return house[id] >= 3 ? house[id] : monsters.has(id) ? 2 : 1;
}

export const factions = [
  { id: 1, numeral: "I", name: "Humans" },
  { id: 3, numeral: "II", name: "Elves" },
  { id: 4, numeral: "III", name: "Dwarves" },
  { id: 5, numeral: "IV", name: "Goblins", full: "Goblins & hobgoblins" },
  { id: 2, numeral: "V", name: "Monsters" },
  { id: 6, numeral: "VI", name: "Mages", full: "Elemental Mages" },
];
