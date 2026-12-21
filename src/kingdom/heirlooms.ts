import type { Gear, TreasureKey } from "../game";
import type { Glyph } from "./treasure";

// Rows in the icon sheet follow the five new realms. Columns are the
// adventures in map order. A name already awarded persists across saves.
// Ironhold uses a separate six-cell atlas, including the campaign book.
export const heirlooms = [
  ["Vigil Bell", "vesper", "ward"],
  ["Stag of Autumn", "thornwake", "briar"],
  ["Legion’s End", "sunderspark", "axe"],
  ["Hearth of Ice", "rimewall", "cinder"],
  ["Phoenix Oath", "reliquary", "axe"],

  ["Grave Penny", "signet", "axe"],
  ["Red Confession", "coalheart", "briar"],
  ["The Thousandth Eye", "reliquary", "briar"],
  ["Mirror of the Heir", "rimewall", "hunter"],
  ["The Widowmaker", "sunderspark", "ward"],

  ["Peakkeeper", "signet", "ward"],
  ["Seventh Light", "thornwake", "cinder"],
  ["The Glass Lung", "reliquary", "mercy"],
  ["Midnight Chime", "rimewall", "ward"],
  ["Windshear", "vesper", "hunter"],

  ["Wayfinder", "signet", "briar"],
  ["Rainseam", "coalheart", "ward"],
  ["Queen of Glass", "reliquary", "ward"],
  ["High Noon", "thornwake", "axe"],
  ["The First Spring", "vesper", "mercy"],

  ["Fourth Knock", "signet", "hunter"],
  ["The Casting Vote", "rimewall", "axe"],
  ["Quiet Silver", "reliquary", "hunter"],
  ["Gearbreaker", "sunderspark", "cinder"],
  ["Mountain’s Due", "coalheart", "axe"],

  ["Prince of Reeds", "signet", "cinder"],
  ["Saltmother", "rimewall", "briar"],
  ["Ember Tongue", "reliquary", "cinder"],
  ["Rain of Iron", "thornwake", "hunter"],
  ["The Last Fang", "sunderspark", "briar"],
] as const satisfies readonly (readonly [string, TreasureKey, Glyph])[];
export type Heirloom = (typeof heirlooms)[number];
export function heirloomIndex(name?: string) {
  return name ? heirlooms.findIndex(([title]) => title === name) : -1;
}

// Mesh IDs follow the atlas order. Append new entries, never reorder these
// slots. Old loot only needs its persisted display name and base power.
export type HeirloomModel = `heirloom-${string}`;
export function modelFor(index: number): HeirloomModel {
  return `heirloom-${String(index).padStart(2, "0")}`;
}
export function heirloomFor(g: Pick<Gear, "regalia" | "treasure">) {
  const i = heirloomIndex(g.regalia);
  return i >= 0 && heirlooms[i][1] === g.treasure ? modelFor(i) : undefined;
}
