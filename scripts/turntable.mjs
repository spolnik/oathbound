import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const output = ".cache/turntable";
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    deviceScaleFactor: 2,
  });
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto("http://localhost:5180/scripts/turntable.html");
  await page.waitForFunction(() => window.review !== undefined);
  const names = await page.evaluate(() => window.roster);
  const ids = process.argv.slice(2).map(Number);
  for (const id of ids.length ? ids : names.keys()) {
    if (!names[id]) throw new Error("Invalid character ID " + id);
    const { name, shots } = await page.evaluate((i) => window.review(i), id);
    for (let [suffix, base64] of shots)
      writeFileSync(
        output + "/" + id + "-" + suffix + ".jpg",
        Buffer.from(base64, "base64"),
      );
    console.log(id, name);
  }
} finally {
  await browser.close();
}
