import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (let city = 0; city < 9; city++) {
    const page = await browser.newPage();
    await page.goto("http://localhost:5181/scripts/capital-bake.html");
    const { name, url } = await page.evaluate(
      (city) => window.bake(city, true),
      city,
    );
    assert(url.startsWith("data:image/webp;base64,") && url.length > 30000);
    await writeFile(
      "public/atlas/" + name + "-academy.webp",
      Buffer.from(url.split(",")[1], "base64"),
    );
    console.log(name, Math.round((url.length * 0.75) / 1024), "KiB");
    await page.close();
  }
} finally {
  await browser.close();
}
