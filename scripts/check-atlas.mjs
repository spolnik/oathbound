import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 850 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const ready = async () =>
    await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  const shot = async (label) =>
    await page.screenshot({
      path: ".cache/atlas-" + label + ".jpg",
      quality: 94,
    });
  const landmark = page.getByLabel("Landmark", { exact: true });
  const zoom = async (n = 1) => {
    for (let i = 0; i < Math.abs(n); i++)
      await page
        .getByLabel(n < 0 ? "Zoom out" : "Zoom in", { exact: true })
        .click();
  };
  const jump = async (i) => {
    await landmark.selectOption({ index: i });
    await expect(page.locator(".mapPlace[aria-pressed=true]")).toBeInViewport();
  };
  async function measure() {
    const data = await page.evaluate(async () => {
      const layer = document.querySelector(".mapDetail"),
        times = [],
        frames = [];
      const field = document.querySelector(".countryView");
      field.focus();
      let last = 0,
        maxPixels = 0;
      for (let i = 0; i < 44; i++) {
        const now = await new Promise(requestAnimationFrame);
        if (i > 3) frames.push(now - last);
        last = now;
        const before = performance.now();
        field.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: i < 30 ? "ArrowRight" : "ArrowLeft",
            bubbles: true,
          }),
        );
        times.push(performance.now() - before);
        maxPixels = Math.max(maxPixels, layer.width * layer.height);
      }
      const p = (a, q) =>
        Number(a.sort((a, b) => a - b)[Math.floor(a.length * q)].toFixed(1));
      return {
        zoom: layer.parentElement.dataset.zoom,
        maxPixels,
        dispatchP95: p(times, 0.95),
        frameMedian: p(frames, 0.5),
        frameP95: p(frames, 0.95),
      };
    });
    console.log(data);
    expect(data.maxPixels).toBeLessThanOrEqual(4_000_000);
  }
  await page.goto("http://localhost:5180/scripts/atlas-review.html");
  await ready();
  await shot("home");
  await measure();
  await zoom(-4);
  await measure();
  await zoom(7);
  await measure();
  for (const tier of [1, 2, 3]) {
    await page
      .locator("header button")
      .nth(tier - 1)
      .click();
    await expect(page.locator(".mapWard")).toHaveAttribute(
      "data-tier",
      "" + tier,
    );
    await shot("tier" + tier);
  }
  await page.getByText("Hide markers", { exact: true }).click();
  for (let i = 2; i <= 12; i++) {
    await jump(i);
    await shot("site" + i);
  }
  for (const chapter of [2, 3, 5]) {
    await page
      .getByLabel("Campaign", { exact: true })
      .selectOption("" + chapter);
    await ready();
    await zoom(3);
    await jump(2);
    await expect(page.locator(".rapidMist")).toHaveCount(chapter === 5 ? 0 : 2);
    await shot("chapter" + chapter);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Campaign", { exact: true }).selectOption("0");
  await ready();
  await page.getByText("Show markers", { exact: true }).click();
  await shot("phone");
  const overlap = await page.evaluate(
    () =>
      document.querySelector("header").getBoundingClientRect().bottom -
      document.querySelector(".atlas").getBoundingClientRect().top,
  );
  expect(overlap).toBeLessThanOrEqual(1);
  await measure();
  await zoom(5);
  await jump(3);
  await shot("phone-bell");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
