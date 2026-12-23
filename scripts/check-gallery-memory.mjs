// Run against a local game in a fresh desktop Edge profile. This probes V8
// after collection. It does not measure video memory or physical phones.
import { chromium, expect } from "@playwright/test";
import { strict as assert } from "node:assert";
import { createServer } from "vite";

const all = process.argv.includes("--all");
// Compare normal navigation with repeated text edits in the search input.
const cards = process.argv.includes("--cards");
const width = process.argv.includes("--narrow") ? 390 : 1366;
const passes = process.argv.includes("--once") ? 1 : 2;
const url = process.env.GALLERY_URL || "http://localhost:5181/";
const vite = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  appType: "custom",
});
const { names } = await vite.ssrLoadModule("/src/game.ts");
const { factions, faction } = await vite.ssrLoadModule("/src/factions.ts");
await vite.close();
const chapters = factions.filter((c) => all || c.id === faction(19));
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  const session = await page.context().newCDPSession(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  await page.goto(url);
  await button("Gallery").click();
  const results = [];
  const start = Date.now();
  const mb = (bytes) => Math.round(bytes / 104857.6) / 10;
  async function sample(stage, pass) {
    await session.send("HeapProfiler.collectGarbage");
    await page.waitForTimeout(100);
    await session.send("HeapProfiler.collectGarbage");
    const { usedSize, backingStorageSize } = await session.send(
      "Runtime.getHeapUsage",
    );
    const { nodes, jsEventListeners } = await session.send(
      "Memory.getDOMCounters",
    );
    const row = {
      stage,
      pass,
      width,
      elapsedMs: Date.now() - start,
      heapMiB: mb(usedSize),
      buffersMiB: mb(backingStorageSize),
      nodes,
      jsEventListeners,
    };
    results.push(row);
    console.log(JSON.stringify(row));
  }
  let first = true;
  const seen = new Set();
  for (let pass = 1; pass <= passes; pass++) {
    for (const c of chapters) {
      if (first || all)
        await button(
          "Chapter " + c.numeral + " · " + (c.full ?? c.name),
        ).click();
      if (first) {
        await button("3D model").click();
        await button("Battle stance").click();
        first = false;
      }
      for (const [id, name] of names.entries()) {
        if (faction(id) !== c.id) continue;
        if (cards) await page.locator("#gallery-" + id).click();
        else await page.getByLabel("Search gallery").fill(name);
        const canvas = page.locator(
          '.showcase canvas[aria-label^="' + name + ' in 3D"]',
        );
        await expect(canvas).toHaveAttribute("data-model", "blender", {
          timeout: 30000,
        });
        await expect(canvas).toHaveAttribute("data-stance", "true");
        await page.waitForTimeout(140);
        if (pass === 1 && !all) await sample(name, pass);
        seen.add(id);
      }
      await page.waitForTimeout(1750);
      await sample(c.name, pass);
    }
  }
  await button("Artwork").click();
  await page.waitForTimeout(3800);
  await sample("closed", passes);
  if (all) assert.equal(seen.size, names.length);
  assert.deepEqual(errors, []);
  console.log(
    "Checked",
    seen.size,
    "distinct models across",
    passes,
    "passes. Maximum sampled buffers",
    Math.max(...results.map((row) => row.buffersMiB)),
    "MiB.",
  );
} finally {
  await browser.close();
}
