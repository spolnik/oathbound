// The standard bake-capital script remains the source of the shared camera
// and Ironhold frame. Bake only changed schools by passing their indices.
import { chromium } from "@playwright/test";
import { writeFile, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const base = JSON.parse(await readFile("src/kingdom/ward.json", "utf8"));
const browser = await chromium.launch({ channel: "msedge" });
try {
  const cities =
    process.argv.length > 2
      ? process.argv.slice(2).map(Number)
      : [1, 2, 3, 4, 5, 6, 7, 8];
  for (const city of cities) {
    assert(Number.isInteger(city) && city >= 1 && city <= 8);
    const page = await browser.newPage();
    page.on("pageerror", (error) => console.error(error));
    await page.goto("http://localhost:5181/scripts/capital-bake.html");
    const { name, chapter, background, buildings, manifest } =
      await page.evaluate((city) => window.bake(city), city);
    assert.deepEqual(manifest.centers, base.centers);
    assert.deepEqual(
      Object.keys(manifest.regions).sort(),
      Object.keys(base.regions).sort(),
    );
    const save = async (suffix, url) => {
      assert(url.startsWith("data:image/webp;base64,"));
      await writeFile(
        "public/atlas/" + name + "-" + suffix + ".webp",
        Buffer.from(url.split(",")[1], "base64"),
      );
    };
    if (city === chapter) await save("background", background);
    await save("buildings", buildings);
    await writeFile(
      "public/atlas/" + name + "-buildings.json",
      JSON.stringify(manifest.regions) + "\n",
    );
    console.log(
      name,
      Math.round((buildings.length * 0.75) / 1024),
      "KiB",
      manifest.regions["9-3"],
    );
    await page.close();
  }
} finally {
  await browser.close();
}
