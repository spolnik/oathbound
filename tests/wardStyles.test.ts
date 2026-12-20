import { it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { banners, native } from "../src/kingdom/economy";
import { backdrop, districts, styleOf, styles } from "../src/kingdom/wardStyle";
import { regions } from "../src/kingdom/ward.json";
import { keepId, buildings } from "../src/kingdom/town";
import { drawDistricts } from "../src/kingdom/drawDistricts";
import { capitalPlots, keepPlot } from "../src/kingdom/capital";
import { startWorld } from "../src/kingdom/world";
import type { WardArt } from "../src/kingdom/wardArt";

const load = (file: string) =>
  readFile(new URL("../public/atlas/" + file, import.meta.url));
it("matches the local terrain to the chapter and the architecture to the chosen house", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    expect(styleOf(chapter, native(chapter))).toBe(chapter);
    expect(backdrop(chapter)).toBe(
      (chapter ? styles[chapter].name : "ward") + "-background",
    );
    for (const house of banners)
      expect(styles[styleOf(chapter, house)].house).toBe(house);
  }
});
it("packs the three keep stages and all nine district meshes into each Blender kit", async () => {
  const expected = [
    "Keep1",
    "Keep2",
    "Keep3",
    ...buildings.map((_, i) => "Plot" + i),
  ].sort();
  for (const { name } of styles) {
    const buffer = await load(name + ".glb");
    expect(buffer.toString("ascii", 0, 4)).toBe("glTF");
    const gltf = JSON.parse(
      buffer.toString("utf8", 20, 20 + buffer.readUInt32LE(12)),
    );
    expect(
      gltf.nodes.map((n: { name: string }) => n.name).sort(),
      name,
    ).toEqual(expected);
    for (const mesh of gltf.meshes) {
      expect(mesh.primitives).toHaveLength(1);
      expect(mesh.primitives[0].attributes.COLOR_0).toBeDefined();
    }
  }
});
it("draws only built districts, moves the scaffold, and upgrades at the same plot", async () => {
  const w = startWorld(0),
    p = w.sides[0];
  p.built = [0, 5];
  p.castleTier = 2;
  p.upgrades = { 0: 2, 5: 1 };
  p.work = { id: 3, ready: 3 };
  for (const [city, style] of styles.entries()) {
    const tiles =
      city === 0
        ? regions
        : JSON.parse((await load(districts(city) + ".json")).toString());
    expect(Object.keys(tiles).sort(), style.name).toEqual(
      Object.keys(regions).sort(),
    );
    const seen: string[] = [];
    const ctx = {
      drawImage(_: unknown, x: number, y: number) {
        const key = Object.keys(tiles).find(
          (k) => tiles[k][0] === x && tiles[k][1] === y,
        );
        seen.push(key!);
      },
    } as unknown as CanvasRenderingContext2D;
    const sheet = { regions: tiles } as WardArt;
    const plots = [...capitalPlots(w), keepPlot(w)];
    drawDistricts(ctx, sheet, plots);
    expect(seen).toEqual([keepId + "-2", "0-2", "5-1", "work-0"]);
    seen.length = 0;
    drawDistricts(ctx, sheet, plots, 5);
    expect(seen).toEqual([keepId + "-2", "0-2", "5-2", "work-0"]);
    expect(p.upgrades[5]).toBe(1);
  }
});
