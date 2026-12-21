// Bake transparent fallback art directly from the Forge's inspection renderer.
import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
const b = await chromium.launch({ channel: "msedge" });
try {
  const page = await b.newPage({
    viewport: { width: 1536, height: 512 },
    deviceScaleFactor: 1.5,
  });
  page.on("pageerror", console.error);
  await page.goto(new URL("/scripts/hoard.html", process.argv[2]).href);
  await page.waitForSelector("body[data-ready=yes]");
  for (const key of ["coalheart", "signet", "reliquary"]) {
    const data = await page
      .locator("#" + key)
      .evaluate((canvas) => canvas.poster());
    if (!data.startsWith("data:image/webp;base64,")) throw Error(key);
    await writeFile(
      "public/hoard/" + key + ".webp",
      Buffer.from(data.split(",")[1], "base64"),
    );
  }
  for (const [i, angle] of [0, Math.PI / 2, Math.PI / 2].entries()) {
    await page
      .locator("canvas")
      .evaluateAll((cs, a) => cs.forEach((c) => c.turn(a)), angle);
    await page.screenshot({
      path: ".cache/hoard-" + i + ".jpg",
      quality: 96,
      scale: "css",
    });
  }
} finally {
  await b.close();
}
