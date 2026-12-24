import { test, expect } from "@playwright/test";
test("Idle valley shares the sun shadow texture across live frames", async ({
  page,
}) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setViewportSize({ width: 1366, height: 840 });
  await page.addInitScript(() => {
    localStorage.setItem("oathbound.graphics", "Balanced");
    const gl = WebGL2RenderingContext.prototype;
    const counters = {
      calls: 0,
      depth: 0,
      frames: [] as number[],
      passes: [] as number[],
    };
    Object.assign(window, { counters });
    for (const key of [
      "drawElements",
      "drawArrays",
      "drawElementsInstanced",
      "drawArraysInstanced",
      "clear",
    ] as const) {
      const fn = gl[key];
      Object.assign(gl, {
        [key]: function (this: WebGL2RenderingContext, ...args: number[]) {
          const canvas = this.canvas;
          if (
            canvas instanceof HTMLCanvasElement &&
            canvas.hasAttribute("data-valley")
          ) {
            if (key === "clear") {
              if ((args[0] & this.DEPTH_BUFFER_BIT) !== 0) counters.depth++;
            } else counters.calls++;
          }
          return Reflect.apply(fn, this, args);
        },
      });
    }
    function tally() {
      if (counters.calls) {
        counters.frames.push(counters.calls);
        counters.passes.push(counters.depth);
      }
      counters.calls = 0;
      counters.depth = 0;
      requestAnimationFrame(tally);
    }
    requestAnimationFrame(tally);
  });
  await page.goto("/#wonders");
  await page.getByRole("button", { name: "Challenge the court" }).click();
  const map = page.locator(".valleyWindow canvas[data-valley=ready]");
  await map.waitFor();
  await expect(map).not.toHaveAttribute("data-shadows", "0");
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    (window as any).counters.start = performance.now();
    (window as any).counters.frames = [];
    (window as any).counters.passes = [];
  });
  await page.waitForFunction(
    () => (window as any).counters.frames.length >= 36,
    undefined,
    { timeout: 42000 },
  );
  const stats = await page.evaluate(() => {
    const c = (window as any).counters;
    const frames = c.frames.slice(-36),
      passes = c.passes.slice(-36);
    return {
      elapsed: performance.now() - c.start,
      calls: frames.reduce((a: number, b: number) => a + b, 0) / 36,
      passes: passes.reduce((a: number, b: number) => a + b, 0) / 36,
      min: Math.min(...passes),
      max: Math.max(...passes),
    };
  });
  console.log("36 idle valley frames", JSON.stringify(stats));
  // Only require reuse on devices that keep up with the live shadow cadence.
  expect(stats.max).toBeGreaterThanOrEqual(2);
  if (stats.elapsed < 3000) expect(stats.min).toBe(1);
  await map.screenshot({
    path: ".cache/valley-" + (process.env.VALLEY_CAPTURE ?? "live") + ".jpg",
  });
  await map.press("+");
  await page.waitForTimeout(900);
  expect(errors).toEqual([]);
});
