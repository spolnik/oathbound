// Sample only frames in which the battle canvas actually drew. A browser
// timestamp measures submission cadence, not time spent inside the GPU.
import { measureBoard } from "./measure-board.mjs";
import { chromium } from "playwright";
const [mode = "Balanced", width = "1366", height = "840"] =
  process.argv.slice(2);
if (!["Balanced", "Cinematic", "Performance"].includes(mode))
  throw Error("Unknown preset");
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: Number(width), height: Number(height) },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await measureBoard(page);
  await page.addInitScript((preset) => {
    localStorage.setItem("oathbound.graphics", preset);
    localStorage.setItem("oathbound.battleSpeed", "4");
    const frames = (window.riderFrames = []);
    const gl = WebGL2RenderingContext.prototype,
      clear = gl.clear;
    let changed = false;
    gl.clear = function (mask) {
      if (this.canvas === window.riderField) changed = true;
      return clear.call(this, mask);
    };
    function sample(t) {
      const c = window.riderField;
      if (changed && c?.isConnected) frames.push([t, c.dataset.riders || ""]);
      changed = false;
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }, mode);
  await page.goto("http://localhost:5181/#cavalry");
  const start = page.getByRole("button", { name: "Ride out" });
  await start.waitFor();
  const before = await page.evaluate(() => performance.now());
  await start.click();
  await page.locator(".orderHeader h2").filter({ hasText: "Rowan" }).waitFor();
  const readyMs = await page
    .locator('.arena canvas[data-backend="WebGL 2"]')
    .evaluate((c, t) => {
      window.riderField = c;
      window.boardMetrics.active = true;
      return Math.round(performance.now() - t);
    }, before);
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await page
    .getByRole("button", { name: "Fight again" })
    .waitFor({ timeout: 135000 });
  const frames = await page.evaluate(() => window.riderFrames);
  if (errors.length || !frames.some(([, r]) => r === "enemy"))
    throw Error(errors.join("\n") || "No enemy ride");
  const { repaints, programs } = await page.evaluate(() => window.boardMetrics);
  console.log({ mode, width, height, readyMs, repaints, programs });
  console.table(
    ["All", "Riders"].map((phase) => {
      const times = frames
        .slice(1)
        .flatMap(([t, r], i) =>
          phase === "All" || r === "enemy" || r === "ally"
            ? [t - frames[i][0]]
            : [],
        )
        .sort((a, b) => a - b);
      const p = (q) => +times[Math.ceil(times.length * q) - 1].toFixed(1);
      return {
        phase,
        intervals: times.length,
        medianMs: p(0.5),
        p95Ms: p(0.95),
        maxMs: p(1),
        over50: times.filter((t) => t > 50).length,
      };
    }),
  );
} finally {
  await browser.close();
}
