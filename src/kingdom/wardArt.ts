import { regions } from "./ward.json";
import { backdrop, districts, styles } from "./wardStyle";

type Regions = Record<string, number[]>;
export type WardArt = {
  background: HTMLImageElement;
  buildings: HTMLImageElement;
  regions: Regions;
  academy?: HTMLImageElement;
  name: string;
};
async function image(name: string) {
  const img = new Image();
  img.src = "/atlas/" + name + ".webp";
  await img.decode();
  return img;
}
async function load(chapter: number, city: number): Promise<WardArt> {
  const name = districts(city);
  const [background, buildings, tiles, academy] = await Promise.all([
    image(backdrop(chapter)),
    image(name),
    city === 0
      ? regions
      : fetch("/atlas/" + name + ".json").then(async (r) => {
          if (!r.ok) throw Error("Missing capital layout");
          return (await r.json()) as Regions;
        }),
    image(styles[city].name + "-academy").catch(() => undefined),
  ]);
  for (const key of Object.keys(regions)) {
    const tile = (tiles as Regions)[key];
    if (
      !Array.isArray(tile) ||
      tile.length !== 6 ||
      !tile.every(Number.isFinite) ||
      tile[0] + tile[2] > buildings.naturalWidth ||
      tile[1] + tile[3] > buildings.naturalHeight
    )
      throw Error("Invalid capital tile " + key);
  }
  return {
    background,
    buildings,
    academy,
    regions: tiles,
    name: styles[city].name,
  };
}

// Share the map's decoded layers with the illustrated castle, but release
// the previous campaign's large sheets when the player switches realms.
let current: { key: string; art: Promise<WardArt | undefined> } | undefined;
export function loadWard(chapter: number, city: number) {
  const key = chapter + "/" + city;
  if (current?.key === key) return current.art;
  const art = load(chapter, city).catch(() => {
    if (current?.art === art) current = undefined;
    return undefined;
  });
  current = { key, art };
  return art;
}
