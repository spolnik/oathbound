// Run while Vite serves localhost:5180. All layers share a locked camera.
import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text());
  });
  await page.goto("http://localhost:5180/scripts/capital-bake.html");
  const { background, buildings, manifest } = await page.evaluate(() =>
    window.bake(),
  );
  for (const [name, url] of Object.entries({ background, buildings })) {
    if (!url.startsWith("data:image/webp;base64,"))
      throw Error("WebP unavailable");
    await writeFile(
      "public/atlas/ward-" + name + ".webp",
      Buffer.from(url.split(",")[1], "base64"),
    );
  }
  await writeFile(
    "src/kingdom/ward.json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
