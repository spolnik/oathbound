import { test, expect, type Page } from "@playwright/test";
import { budget, presets, type Preset } from "../src/graphics";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function set(page: Page, mode: Preset) {
  await button(page, "Graphics").click();
  const panel = page.getByRole("dialog", { name: "Graphics" });
  await expect(panel).toBeVisible();
  await button(page, mode).click();
  await expect(button(page, mode)).toHaveAttribute("aria-pressed", "true");
  await expect(panel.locator("canvas")).toHaveAttribute("data-graphics", mode, {
    timeout: 15000,
  });
  await button(page, "Rotate right").click();
  await button(page, "Done").click();
  await expect(panel).toBeHidden();
}
function errorsOn(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (
      msg.type() === "error" ||
      /GL_INVALID|INVALID_(OPERATION|VALUE)|shader error/i.test(msg.text())
    )
      errors.push(msg.text());
  });
  return errors;
}

for (const mode of presets)
  test(
    mode + " renders rain, spell impacts and a castle across a resize",
    { tag: "@workshop" },
    async ({ page }, info) => {
      test.setTimeout(60000);
      const errors = errorsOn(page);
      await page.setViewportSize({ width: 1550, height: 950 });
      await page.goto("/");
      await set(page, mode);
      await page.goto("/scripts/courtyard.html?mage");
      await expect(page.locator("#veil")).toHaveCount(0, { timeout: 20000 });
      const field = page.locator("canvas");
      await expect(field).toHaveAttribute("data-graphics", mode);
      await expect(field).toHaveAttribute(
        "data-shadows",
        String({ Performance: 768, Balanced: 1536, Cinematic: 3072 }[mode]),
      );
      const ratio = await field.evaluate(
        (n: HTMLCanvasElement) => n.width / n.clientWidth,
      );
      if (mode === "Performance") expect(ratio).toBeLessThan(1);
      else expect(ratio).toBeCloseTo(mode === "Cinematic" ? 1.25 : 1, 2);
      await page
        .getByRole("combobox")
        .selectOption({ label: "3 · Veyr · Pyre of dawn" });
      await button(page, "Impact").click();
      await expect(field).toHaveAttribute("data-scorches", "4");
      await field.screenshot({ path: info.outputPath(mode + "-fire.png") });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("slider").fill("605");
      await expect
        .poll(() =>
          field.evaluate((node: HTMLCanvasElement) => node.height > node.width),
        )
        .toBe(true);
      await field.screenshot({ path: info.outputPath(mode + "-touch.png") });
      await page.goto("/scripts/courtyard.html?land=keep");
      await expect(page.locator("#veil")).toHaveCount(0, { timeout: 15000 });
      await expect(field).toHaveAttribute("data-surface", "keep");
      await field.screenshot({ path: info.outputPath(mode + "-ice.png") });
      await page.goto("/scripts/capital-review.html");
      const city = page.locator("canvas[data-terrain=ready]");
      await expect(city).toHaveAttribute("data-graphics", mode, {
        timeout: 20000,
      });
      await city.screenshot({ path: info.outputPath(mode + "-keep.png") });
      expect(errors).toEqual([]);
    },
  );

test("campaign days and graphics persist independently, including switching at the realm chooser", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors = errorsOn(page);
  await page.goto("/");
  await set(page, "Performance");
  await button(page, "Begin the King’s Road").click();
  await button(page, "Skip story").click();
  await button(page, "End turn").click();
  await expect(page.locator(".warTime")).toContainText("Day 2");
  const relief = page.locator(".highlands[data-relief=ready]");
  await expect(relief).toHaveAttribute("data-graphics", "Performance", {
    timeout: 15000,
  });
  const area = await relief.evaluate(
    (n: HTMLCanvasElement) => n.width * n.height,
  );
  expect(area).toBeLessThan(budget.Performance.atlas + 2000);
  await button(page, "Campaigns").click();
  await set(page, "Cinematic");
  await page.reload();
  await page
    .getByRole("button", { name: /Continue · The King's Road · Day 2/ })
    .click();
  await expect(page.locator(".warTime")).toContainText("Day 2");
  await expect(relief).toHaveAttribute("data-graphics", "Cinematic", {
    timeout: 15000,
  });
  expect(errors).toEqual([]);
});

test("Adventure settings reach the gallery and summons on a narrow screen", async ({
  page,
}, info) => {
  test.setTimeout(55000);
  const errors = errorsOn(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await button(page, "New game").click();
  await button(page, "Settings").click();
  await set(page, "Cinematic");
  await button(page, "Close").click();
  await button(page, "Gallery").click();
  await page.getByText("3D model", { exact: true }).click();
  const art = page.locator(".artViewport canvas[data-model=blender]");
  await expect(art).toHaveAttribute("data-graphics", "Cinematic", {
    timeout: 15000,
  });
  await art.screenshot({ path: info.outputPath("hero.png") });
  await button(page, "Summon").click();
  await expect(page.locator(".ritual canvas")).toHaveAttribute(
    "data-graphics",
    "Cinematic",
    { timeout: 15000 },
  );
  await button(page, "Free preview").click();
  await expect(page.locator(".arrivalNames h2")).toHaveText("Seraph", {
    timeout: 15000,
  });
  await button(page, "Skip").click();
  await expect(page.locator("header").getByTitle("Gems")).toHaveText("1,200");
  expect(errors).toEqual([]);
});

test("graphics stay selectable when the preview cannot load", async ({
  page,
}) => {
  // The production artwork worker also requests the model on a cache miss.
  await page.context().route("**/hoard/signet.glb", (route) => route.abort());
  await page.goto("/");
  await button(page, "Graphics").click();
  await expect(page.getByText("Still view · 3D unavailable")).toBeVisible();
  await expect(page.locator(".relicView img")).toBeVisible();
  await button(page, "Performance").click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Graphics" })).toHaveCount(0);
  await page.reload();
  await button(page, "Graphics").click();
  await expect(button(page, "Performance")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(page, "Done").click();
  await expect(button(page, "Begin the King’s Road")).toBeVisible();
});

test("The dragon lighting preference persists separately and reports when WebGPU is missing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const field = page.getByRole("checkbox", {
    name: /WebGPU lighting for dragon battles/,
  });
  await button(page, "Graphics").click();
  await expect(field).not.toBeChecked();
  const supported = await page.evaluate(() => !!navigator.gpu);
  if (supported) {
    await field.check();
    await button(page, "Performance").click();
    await page.screenshot({ path: ".cache/dragon-setting.jpg", quality: 94 });
    await button(page, "Done").click();
    await page.reload();
    await button(page, "Graphics").click();
    await expect(field).toBeChecked();
    await expect(button(page, "Performance")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await field.uncheck();
    await button(page, "Done").click();
    await page.reload();
    await button(page, "Graphics").click();
    await expect(field).not.toBeChecked();
  }
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "gpu", { value: undefined }),
  );
  await page.reload();
  await button(page, "Graphics").click();
  await expect(field).toBeDisabled();
  await expect(
    page.getByText("This browser currently uses WebGL 2."),
  ).toBeVisible();
  await button(page, "Done").click();
});

for (const width of [1366, 390]) {
  test(
    "Open Epic directly in 3D and switch views at " + width,
    async ({ page }) => {
      test.setTimeout(80000);
      const errors = errorsOn(page);
      const click = (name: string) => button(page, name).click();
      const maps: string[] = [];
      page.on("request", (r) => {
        if (r.url().includes("/atlas/wilds.webp")) maps.push(r.url());
      });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 840 });
      await page.goto("/");
      await click("Graphics");
      const option = page.getByRole("checkbox", {
        name: /Open campaigns in 3D/,
      });
      await expect(option).not.toBeChecked();
      await option.check();
      await click("Performance");
      if (process.env.REVIEW)
        await page.screenshot({
          path: ".cache/fast-start-" + width + ".jpg",
          quality: 95,
        });
      await click("Done");
      await click("Kingdoms");
      await page.getByLabel("Campaign size").selectOption("epic");
      await click("Begin campaign");
      await expect(button(page, "Skip story")).toBeVisible();
      await expect(
        page.locator("canvas.country, .valleyWindow canvas"),
      ).toHaveCount(0);
      await click("Skip story");
      const valley = page.locator(".valleyWindow canvas[data-valley=ready]");
      const atlas = page.locator("canvas.country[data-terrain=ready]");
      await expect(valley).toBeVisible({ timeout: 20000 });
      await expect(valley).toHaveAttribute("data-graphics", "Performance");
      await expect(atlas).toHaveCount(0);
      await page.reload();
      await page
        .getByRole("button", { name: /^Continue ·/ })
        .first()
        .click();
      await expect(valley).toBeVisible({ timeout: 20000 });
      expect(maps).toEqual([]);
      const meter = page.locator(".valleyMap .rideMeter");
      const moves = await meter.innerText();
      if (width === 390) await click("Painted map");
      else
        await valley.evaluate((el) =>
          el.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
        );
      await expect(atlas).toBeVisible({ timeout: 20000 });
      expect(maps.length).toBeGreaterThan(0);
      await click("Explore in 3D");
      await expect(valley).toBeVisible({ timeout: 20000 });
      await expect(meter).toHaveText(moves);
      await click("End turn");
      await expect(page.locator(".warTime")).toContainText("Day 2", {
        timeout: 20000,
      });
      await expect(valley).toBeVisible({ timeout: 20000 });
      await click("Campaigns");
      await click("Graphics");
      await expect(option).toBeChecked();
      await option.uncheck();
      await click("Done");
      await page.reload();
      await page
        .getByRole("button", { name: /^Continue ·/ })
        .first()
        .click();
      await expect(atlas).toBeVisible({ timeout: 20000 });
      await expect(valley).toHaveCount(0);
      await expect(page.locator(".warTime")).toContainText("Day 2");
      expect(errors).toEqual([]);
    },
  );
}
