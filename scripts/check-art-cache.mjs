// Run after npm run build. A fresh loopback origin isolates worker and save data.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { strict as assert } from "node:assert";
import { chromium, expect } from "@playwright/test";

const hits = new Map();
let busy = 0,
  peak = 0;
const server = createServer(async (req, res) => {
  const name = new URL(req.url, "http://localhost").pathname;
  const file = resolve("dist", "." + (name === "/" ? "/index.html" : name));
  const n = (hits.get(name) || 0) + 1;
  hits.set(name, n);
  if (!file.startsWith(resolve("dist") + sep)) return res.writeHead(404).end();
  const data = await readFile(file).catch(() => undefined);
  if (!data) return res.writeHead(404).end();
  if (name.startsWith("/knights/")) {
    busy++;
    peak = Math.max(peak, busy);
    res.on("close", () => busy--);
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
  if (name === "/knights/0.glb" && n <= 3) return res.writeHead(503).end();
  res.setHeader(
    "Content-Type",
    {
      ".js": "text/javascript",
      ".css": "text/css",
      ".html": "text/html",
      ".glb": "model/gltf-binary",
      ".webp": "image/webp",
      ".png": "image/png",
      ".svg": "image/svg+xml",
      ".woff2": "font/woff2",
      ".json": "application/json",
      ".mp3": "audio/mpeg",
    }[extname(file)] || "application/octet-stream",
  );
  res.setHeader("Cache-Control", "no-store");
  if (name === "/knights/23.glb" && n === 1) {
    // Successful headers and a partial body, then no more bytes.
    res.setHeader("Content-Length", data.length);
    res.write(data.subarray(0, 20000));
    return;
  }
  if (name === "/knights/24.glb" && n === 1) {
    res.setHeader("Content-Length", data.length);
    res.write(data.subarray(0, 20000));
    await new Promise((resolve) => setTimeout(resolve, 6000));
    res.write(data.subarray(20000, 40000));
    await new Promise((resolve) => setTimeout(resolve, 6000));
    return res.end(data.subarray(40000));
  }
  if (name === "/knights/2.glb" && n === 1) {
    res.setHeader("Content-Length", data.length);
    res.write(data.subarray(0, 20000));
    return setTimeout(() => res.destroy(), 100);
  }
  if (
    (name === "/arts-of-war.png" ||
      name.startsWith("/knights/ComplexionRowan.")) &&
    n === 1
  )
    data[0] ^= 1;
  res.end(data);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const graphics = page.getByRole("button", { name: "Graphics", exact: true });
  await graphics.click();
  const downloads = page.getByRole("button", { name: "Download Artwork" });
  await expect(downloads).toBeVisible();
  await downloads.click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({
    timeout: 30000,
  });
  assert.equal(hits.get("/arts-of-war.png"), 2);
  await page.screenshot({ path: ".cache/art1440.jpg" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".cache/art390.jpg" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const siege = async () => {
    await page.goto("about:blank");
    await page.goto(url + "/#siege");
    await page.getByRole("button", { name: "Begin siege" }).click();
  };
  await siege();
  const retry = page.getByRole("button", { name: "Retry downloads" });
  await expect(retry).toBeVisible({ timeout: 30000 });
  assert.equal(hits.get("/knights/0.glb"), 3);
  assert.equal(hits.get("/knights/2.glb"), 2);
  await page.screenshot({ path: ".cache/artRetry.jpg" });
  await retry.click();
  const ready = page.locator("canvas[data-gate=closed]");
  await expect(ready).toBeVisible({ timeout: 30000 });
  assert.equal(hits.get("/knights/0.glb"), 4);
  const models = () => [...hits].filter(([key]) => key.startsWith("/knights/"));
  const first = models();
  const face = first.filter(([key]) =>
    key.startsWith("/knights/ComplexionRowan."),
  );
  assert.equal(face.length, 1);
  assert.equal(face[0][1], 2);
  assert.equal(
    first.filter(([key]) => key.startsWith("/knights/BrocadeRowan.")).length,
    1,
  );
  await siege();
  await expect(ready).toBeVisible({ timeout: 30000 });
  assert.deepEqual(models(), first);
  assert.equal(hits.get("/arts-of-war.png"), 2);
  const started = Date.now();
  const lengths = await page.evaluate(async () =>
    Promise.all(
      [23, 24, 23].map(async (id) => {
        const response = await fetch("/knights/" + id + ".glb", {
          signal: AbortSignal.timeout(25000),
        });
        return (await response.arrayBuffer()).byteLength;
      }),
    ),
  );
  for (const [i, id] of [23, 24, 23].entries()) {
    assert.equal(
      lengths[i],
      (await readFile("dist/knights/" + id + ".glb")).length,
    );
  }
  assert.equal(hits.get("/knights/23.glb"), 2);
  assert.equal(hits.get("/knights/24.glb"), 1);
  console.log(
    "Stalled, slow and shared models ready in",
    Date.now() - started,
    "ms",
  );
  // A full chapter can displace an old decoded template. Reopening its
  // artwork should hydrate it from verified bytes even with the network off.
  await page.goto(url);
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  await button("Gallery").click();
  await button("Chapter II · Elves").click();
  const revisits = [];
  page.on("response", (response) => {
    if (new URL(response.url()).pathname === "/knights/19.glb")
      revisits.push(response.fromServiceWorker());
  });
  async function visit(name) {
    await page.getByLabel("Search gallery").fill(name);
    await expect(page.locator(".bioHeader")).toContainText(name);
    await expect(page.locator(".showcase canvas")).toHaveAccessibleName(
      new RegExp("^" + name + " in 3D"),
    );
    await expect(page.locator(".showcase canvas")).toHaveAttribute(
      "data-model",
      "blender",
      { timeout: 15000 },
    );
  }
  await button("3D model").click();
  for (const name of [
    "Lethiel",
    "Oryn",
    "Lethiel",
    "Nimue",
    "Talan",
    "Eirwen",
    "Faelar",
    "Sylra",
    "Ithil",
  ])
    await visit(name);
  assert.deepEqual(revisits, [true]);
  const before = models();
  await page.context().setOffline(true);
  await visit("Lethiel");
  assert.deepEqual(revisits, [true, true]);
  assert.deepEqual(models(), before);
  console.log(
    "The first archer stayed warm on an immediate revisit and reloaded offline after eviction.",
  );
  assert.ok(peak <= 2);
  assert.deepEqual(errors, []);
  console.log(
    "Verified artwork pack, corruption, interruption, retries, peak model downloads",
    peak,
    "and zero repeat model requests for",
    first.length,
    "model files.",
  );
} finally {
  await browser.close();
  server.close();
}
