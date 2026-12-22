// Run against the disposable review pages, never a campaign save.
import { chromium, expect } from "@playwright/test";
const base = process.env.OATHBOUND_REVIEW_URL ?? "http://localhost:5181";
const names = [
  "ironhold",
  "briarwatch",
  "frosthaven",
  "starfall",
  "copperhall",
  "emberfen",
  "nightfall",
  "aether",
  "redmarch",
];
const browser = await chromium.launch({ channel: "msedge" });
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 850 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  const capture = async (label, area) =>
    area.screenshot({ path: ".cache/ward-" + label + ".jpg", quality: 94 });
  await page.goto(base + "/scripts/atlas-review.html");
  await page.getByText("Hide markers", { exact: true }).click();
  for (const [chapter, name] of names.slice(0, 6).entries()) {
    await page
      .getByLabel("Campaign", { exact: true })
      .selectOption(String(chapter));
    const ward = page.locator(".mapWard[data-kit=" + name + "]");
    await expect(ward.locator("canvas")).toBeInViewport();
    for (let i = 0; i < 4; i++)
      await page.getByLabel("Zoom in", { exact: true }).click();
    const appearances = new Set();
    for (let i = 1; i <= 3; i++) {
      await page
        .locator("header button")
        .nth(i - 1)
        .click();
      await expect(ward).toHaveAttribute("data-tier", "" + i);
      await expect(ward).toHaveAttribute(
        "data-plots",
        ["", "0,1,3,7,8", "0,1,2,3,4,5,6,7,8"][i - 1],
      );
      if (i === 2) await expect(ward).toHaveAttribute("data-project", "4");
      const result = await ward.locator("canvas").evaluate((el) => {
        const g = el.getContext("2d"),
          edge = g.getImageData(0, 0, el.width, 2).data;
        return {
          cropped: edge.some((v, i) => i % 4 === 3 && v > 50),
          bytes: el.toDataURL().length,
        };
      });
      expect(result.cropped, name + " top edge").toBe(false);
      expect(result.bytes).toBeGreaterThan(50000);
      appearances.add(result.bytes);
      await capture(name + "-map" + i, ward.locator("canvas"));
    }
    expect(appearances.size).toBe(3);
    console.log(name, "map tiers OK");
  }
  for (const flat of [false, true]) {
    if (flat)
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type.startsWith("webgl")
            ? null
            : get.call(this, type, ...args);
        };
      });
    await page.goto(base + "/scripts/capital-review.html");
    for (const [i, name] of names.entries()) {
      await page.getByLabel("Capital style").selectOption(String(i));
      const view = page.locator(
        ".capitalView canvas[data-terrain=ready][data-kit=" + name + "]",
      );
      await expect(view).toBeVisible({ timeout: 12000 });
      await expect(view).toHaveCount(1);
      await expect(page.locator(".capitalPainting")).toHaveCount(flat ? 1 : 0);
      await expect(page.locator("[data-plot]")).toHaveCount(9);
      await capture(name + (flat ? "-paint" : "-3d"), view);
      console.log(name, flat ? "illustrated" : "3D");
    }
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
