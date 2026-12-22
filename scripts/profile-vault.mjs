// Run against the local development server. Sample the same attacks and
// camera on every run. Results include all geometry, shadows and effects.
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const dir = ".cache/vault-frames";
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
  }, mode);
  await page.goto("http://localhost:5181/scripts/courtyard.html?vault");
  await page.locator("#veil").waitFor({ state: "detached" });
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
      const idle = draw(0),
        hit = draw(550),
        embers = draw(675);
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
