// Run against the local development server. Sample the same attacks and
// camera on every run. Results include all geometry, shadows and effects.
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const native = process.argv[5] === "webgpu";
const dir = native ? ".cache/vault-frames-gpu" : ".cache/vault-frames";
const [mode = "Balanced", width = "1366", height = "840"] =
  process.argv.slice(2);
if (!["Performance", "Balanced", "Cinematic"].includes(mode))
  throw Error("Choose Performance, Balanced or Cinematic");
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: Number(width), height: Number(height) },
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.addInitScript((preset) => {
    localStorage.setItem("oathbound.graphics", preset);
    window.submissions = 0;
    const gl = WebGL2RenderingContext.prototype;
    for (const method of [
      "drawArrays",
      "drawElements",
      "drawArraysInstanced",
      "drawElementsInstanced",
    ]) {
      const fn = gl[method];
      gl[method] = function (...args) {
        window.submissions++;
        return fn.apply(this, args);
      };
    }
    if (typeof GPURenderPassEncoder !== "undefined") {
      const proto = GPURenderPassEncoder.prototype;
      for (const method of [
        "draw",
        "drawIndexed",
        "drawIndirect",
        "drawIndexedIndirect",
      ]) {
        const fn = proto[method];
        proto[method] = function (...args) {
          window.submissions++;
          return fn.apply(this, args);
        };
      }
    }
  }, mode);
  await page.goto(
    "http://localhost:5181/scripts/courtyard.html?vault" +
      (native ? "&webgpu" : ""),
  );
  await page.locator("#veil").waitFor({ state: "detached" });
  const meta = await page
    .locator("canvas")
    .evaluate((c) => ({
      backend: c.dataset.backend,
      firstMs: c.dataset.firstMs,
    }));
  if (meta.backend !== (native ? "WebGPU" : "WebGL 2"))
    throw Error("Requested renderer unavailable");
  console.log(meta);
  const options = await page
    .locator("#step option")
    .evaluateAll((options) =>
      options
        .filter((x) => x.textContent.includes("Breath ·"))
        .map((x) => x.value),
    );
  if (options.length < 3) throw Error("Missing the third breath");
  const rows = [];
  for (const [name, index] of [
    ["Breath", 0],
    ["Inferno", 2],
  ]) {
    await page.selectOption("#step", options[index]);
    const stats = await page.evaluate(async () => {
      const seek = document.querySelector("input");
      function draw(position) {
        window.submissions = 0;
        seek.value = String(position);
        seek.dispatchEvent(new Event("input"));
        return window.submissions;
      }
      // Submit each pose on its own frame, as during battle playback.
      const sample = async (position) => {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        return draw(position);
      };
      const idle = await sample(0),
        hit = await sample(550),
        embers = await sample(675);
      const intervals = [];
      let last;
      for (let j = 0; j < 68; j++) {
        const now = await new Promise((resolve) =>
          requestAnimationFrame(resolve),
        );
        if (j >= 8) intervals.push(now - last);
        last = now;
        draw(360 + 8 * j);
      }
      intervals.sort((a, b) => a - b);
      return {
        idle,
        hit,
        embers,
        medianMs: intervals[30].toFixed(1),
        p95Ms: intervals[56].toFixed(1),
      };
    });
    rows.push({ name, mode, width, height, ...stats });
    for (const pos of [0, 445, 550, 675, 735, 860]) {
      await page.getByRole("slider").fill(String(pos));
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      await page.screenshot({
        path: dir + "/" + mode + "-" + width + "-" + name + "-" + pos + ".jpg",
        quality: 95,
      });
    }
  }
  console.table(rows);
  if (errors.length) throw Error(errors.join("\n"));
  console.log("Frames saved in " + dir);
} finally {
  await browser.close();
}
