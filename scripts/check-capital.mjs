// Run against the local Vite server without opening the real application.
import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 850 },
  });
  const failures = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") failures.push(msg.text());
  });
  await page.goto("http://localhost:5180/scripts/capital-review.html");
  const town = page.locator(".keepVista");
  const canvas = town.locator("canvas[data-kit=ironhold][data-terrain=ready]");
  await expect(canvas).toBeVisible();
  for (const [index, name] of ["timber", "reinforced", "stone"].entries()) {
    await page.locator(".workbar button").nth(index).click();
    await expect(canvas).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({
      path: ".cache/ironhold-" + name + ".jpg",
      quality: 94,
    });
    if (index === 2) {
      for (const size of ["desktop", "phone"]) {
        if (size === "phone")
          await page.setViewportSize({ width: 390, height: 844 });
        await expect(canvas).toBeVisible();
        for (const zoom of ["wide", "medium", "close"]) {
          const times = await canvas.evaluate(async (el, zoom) => {
            const key = (key) =>
              el.dispatchEvent(
                new KeyboardEvent("keydown", { key, bubbles: true }),
              );
            key("Home");
            await new Promise((resolve) => setTimeout(resolve, 560));
            for (let i = 0; i < { wide: 0, medium: 2, close: 4 }[zoom]; i++)
              key("+");
            const readings = [];
            let last;
            for (let frame = 0; frame < 50; frame++) {
              key(frame % 2 ? "ArrowLeft" : "ArrowRight");
              const t = await new Promise((resolve) =>
                requestAnimationFrame(resolve),
              );
              if (frame >= 10) readings.push(t - last);
              last = t;
            }
            return readings.sort((a, b) => a - b);
          }, zoom);
          console.log(
            size,
            zoom,
            "ms per frame · median",
            times[19].toFixed(1),
            "p95",
            times[37].toFixed(1),
          );
        }
      }
    }
  }
  expect(failures).toEqual([]);
} finally {
  await browser.close();
}
