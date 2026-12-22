// Rehearse a complete fight in an isolated profile. Mark display frames
// with WebGPU submissions and watch for pipeline creation during combat.
// This measures browser cadence. GPU completion can happen later.
import { measureBoard } from "./measure-board.mjs";
import { chromium } from "playwright";

const [mode = "Balanced", width = "1366", height = "840"] =
  process.argv.slice(2);
const speed =
  process.argv.find((arg) => arg.startsWith("--speed="))?.slice(8) ?? "4";
if (!["1", "2", "4"].includes(speed)) throw Error("Use --speed=1, 2 or 4");
if (!["Performance", "Balanced", "Cinematic"].includes(mode))
  throw Error("Unknown preset");
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({
    viewport: { width: Number(width), height: Number(height) },
  });
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await measureBoard(p);
  await p.addInitScript(
    ({ preset, detail, speed }) => {
      localStorage.setItem("oathbound.graphics", preset);
      localStorage.setItem("oathbound.battleSpeed", speed);
      const queue = GPUQueue.prototype,
        send = queue.submit;
      const rec = (window.vaultStats = {
        frames: [],
        active: false,
        pipelines: 0,
        draws: 0,
        triangles: 0,
        indirect: 0,
        peakBufferBytes: 0,
      });
      let dirty = false;
      queue.submit = function (...args) {
        dirty = true;
        return send.apply(this, args);
      };
      const topologies = new WeakMap();
      if (detail) {
        // Count direct draws separately. Do not guess the primitive count
        // stored in indirect command buffers or include textures in buffer size.
        const encoder = GPURenderPassEncoder.prototype;
        const bind = encoder.setPipeline;
        const bound = new WeakMap();
        encoder.setPipeline = function (pipeline) {
          bound.set(this, topologies.get(pipeline));
          return bind.apply(this, arguments);
        };
        for (const name of [
          "draw",
          "drawIndexed",
          "drawIndirect",
          "drawIndexedIndirect",
        ]) {
          const draw = encoder[name];
          encoder[name] = function (count, instances = 1) {
            if (rec.active && rec.canvas.isConnected) {
              rec.draws++;
              if (name.endsWith("Indirect")) rec.indirect++;
              else if (bound.get(this) === "triangle-list")
                rec.triangles += Math.floor(count / 3) * instances;
              else if (bound.get(this) === "triangle-strip")
                rec.triangles += Math.max(0, count - 2) * instances;
            }
            return draw.apply(this, arguments);
          };
        }
        let allocated = 0;
        const buffers = new WeakSet();
        const create = GPUDevice.prototype.createBuffer,
          destroy = GPUBuffer.prototype.destroy;
        GPUDevice.prototype.createBuffer = function (desc) {
          const buf = create.call(this, desc);
          if (!rec.canvas || rec.canvas.isConnected) {
            allocated += buf.size;
            buffers.add(buf);
            rec.peakBufferBytes = Math.max(rec.peakBufferBytes, allocated);
          }
          return buf;
        };
        GPUBuffer.prototype.destroy = function () {
          if (buffers.delete(this)) allocated -= this.size;
          return destroy.call(this);
        };
      }
      for (const name of [
        "createRenderPipeline",
        "createRenderPipelineAsync",
      ]) {
        const fn = GPUDevice.prototype[name];
        GPUDevice.prototype[name] = function (...args) {
          if (rec.active && rec.canvas?.isConnected) rec.pipelines++;
          const pipeline = fn.apply(this, args);
          if (detail) {
            const topology = args[0].primitive?.topology ?? "triangle-list";
            if (name.endsWith("Async"))
              pipeline.then(
                (p) => topologies.set(p, topology),
                () => {},
              );
            else topologies.set(pipeline, topology);
          }
          return pipeline;
        };
      }
      function tick(t) {
        if (rec.active && dirty && rec.canvas?.isConnected) rec.frames.push(t);
        dirty = false;
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    },
    { preset: mode, speed, detail: process.argv.includes("--detail") },
  );
  await p.goto("http://localhost:5181/#ashwing");
  const button = (name) => p.getByRole("button", { name });
  await p.getByRole("checkbox", { name: /WebGPU lighting/ }).check();
  await p.evaluate(() => {
    window.vaultStats.start = performance.now();
  });
  await button("Enter the vault").click();
  const field = p.locator(".arena canvas[data-backend=WebGPU]");
  await field.waitFor();
  await button(/Move to D3/).waitFor();
  const ready = await field.evaluate((canvas) => {
    const stats = window.vaultStats;
    stats.canvas = canvas;
    return Math.round(performance.now() - stats.start);
  });
  await button(/Move to D3/).click();
  await button(/^Moved$/).waitFor();
  await button(/^Piercing shot/).click();
  await button(/Target Ashwing/).click();
  await p.locator(".orderHeader h2").filter({ hasText: "Aldric" }).waitFor();
  await p.getByRole("switch", { name: "Auto battle" }).click();
  await p.evaluate(() => {
    window.vaultStats.active = true;
    window.boardMetrics.active = true;
  });
  await button("Fight again").waitFor({
    timeout: speed === "1" ? 240000 : 125000,
  });
  const { frames, pipelines, draws, triangles, indirect, peakBufferBytes } =
    await p.evaluate(() => {
      const { canvas, ...results } = window.vaultStats;
      return results;
    });
  if (frames.length < 2 || errors.length)
    throw Error(errors.join("\n") || "No native frames");
  const intervals = frames
    .slice(1)
    .map((v, i) => v - frames[i])
    .sort((a, b) => a - b);
  const percentile = (fraction) =>
    +intervals[Math.ceil(intervals.length * fraction) - 1].toFixed(1);
  const { repaints } = await p.evaluate(() => window.boardMetrics);
  console.table([
    {
      mode,
      speed,
      repaints,
      width,
      height,
      readyMs: ready,
      frames: frames.length,
      seconds: +((frames.at(-1) - frames[0]) / 1000).toFixed(1),
      pipelines,
      medianMs: percentile(0.5),
      p95Ms: percentile(0.95),
      maxMs: percentile(1),
      over50: intervals.filter((v) => v > 50).length,
    },
  ]);
  if (process.argv.includes("--detail"))
    console.table([
      {
        meanDraws: Math.round(draws / frames.length),
        meanTriangles: Math.round(triangles / frames.length),
        indirect,
        peakBufferMiB: +(peakBufferBytes / 1048576).toFixed(1),
      },
    ]);
} finally {
  await browser.close();
}
