import type { House } from "./economy";

// Ground follows the campaign. Architecture follows the ruling house, with
// three regional human schools. These indices also select the masonry palette.
export const styles = [
  { name: "ironhold", house: "human", chapter: 0 },
  { name: "briarwatch", house: "human", chapter: 1 },
  { name: "frosthaven", house: "human", chapter: 2 },
  { name: "starfall", house: "elf", chapter: 3 },
  { name: "copperhall", house: "dwarf", chapter: 4 },
  { name: "emberfen", house: "goblin", chapter: 5 },
  { name: "nightfall", house: "undead", chapter: 1 },
  { name: "aether", house: "elemental", chapter: 2 },
  { name: "redmarch", house: "hobgoblin", chapter: 5 },
] as const;
export function styleOf(chapter: number, house: House) {
  if (house === "human" && (chapter === 1 || chapter === 2)) return chapter;
  return Math.max(
    0,
    styles.findIndex((s) => s.house === house),
  );
}
export const backdrop = (chapter: number) =>
  chapter === 0 ? "ward-background" : styles[chapter].name + "-background";
export const districts = (city: number) =>
  city === 0 ? "ward-buildings" : styles[city].name + "-buildings";
