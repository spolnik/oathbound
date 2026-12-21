// Pack the original six square surfaces. Only the active realm is requested.
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";

const source = readFileSync("art/regions.png");
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage();
  const tiles = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const size = image.width / 3;
    if (size !== image.height / 2 || size < 512)
      throw Error("Expected six square regions");
    const canvas = document.createElement("canvas");
    const margin = 4;
    canvas.width = canvas.height = size - 2 * margin;
    const ctx = canvas.getContext("2d");
    return Array.from({ length: 6 }, (_, i) => {
      ctx.drawImage(
        image,
        -size * (i % 3) - margin,
        -size * Math.floor(i / 3) - margin,
      );
      return canvas.toDataURL("image/webp", 0.91).split(",")[1];
    });
  }, source.toString("base64"));
  tiles.forEach((s, i) => {
    const bytes = Buffer.from(s, "base64");
    writeFileSync("public/atlas/terrain-" + i + ".webp", bytes);
    console.log(i, bytes.length);
  });
} finally {
  await browser.close();
}
