import { test, expect } from "@playwright/test";
const preview = "/scripts/atlas-review.html";
test("losing the terrain context repaints the campaign and restores the same view", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(preview);
  const relief = page.locator(".highlands");
  await expect(relief).toBeVisible({ timeout: 15000 });
  const position = await page.locator(".overland").getAttribute("style");
  await relief.evaluate((canvas: HTMLCanvasElement) => {
    const ext = canvas
      .getContext("webgl2")!
      .getExtension("WEBGL_lose_context")!;
    Object.assign(window, { recoverTerrain: () => ext.restoreContext() });
    ext.loseContext();
  });
  await expect(relief).toBeHidden();
  await expect(page.locator(".guardTerrain")).toBeVisible();
  await expect(page.locator(".mapDetail[data-painted]")).toBeVisible();
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  await page.evaluate(() =>
    (window as Window & { recoverTerrain: () => void }).recoverTerrain(),
  );
  await expect(relief).toBeVisible();
  await expect(page.locator(".guardTerrain")).toBeHidden();
  await expect(page.locator(".overland")).toHaveAttribute("style", position!);
  expect(errors).toEqual([]);
});
test("riding out returns to the same keep with no lingering dust", async ({
  page,
}) => {
  await page.goto(preview);
  await expect(page.locator(".highlands")).toBeVisible({ timeout: 15000 });
  const mount = page.locator(".standardBearer").first();
  const start = await mount.getAttribute("style");
  const ride = page.getByRole("button", { name: "Ride out" });
  await ride.click();
  await expect(page.locator(".hoofDust").first()).toBeVisible();
  await expect(mount).not.toHaveAttribute("style", start!);
  await expect(ride).toBeEnabled();
  await expect(mount).toHaveAttribute("data-walk", "0");
  await expect(mount).toHaveAttribute("style", start!);
  await expect(page.locator(".hoofDust")).toHaveCount(0);
});
test("reduced motion keeps the relief, suppresses the ride and still allows zoom", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(preview);
  const relief = page.locator(".highlands");
  await expect(relief).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".realmSky")).toBeHidden();
  await page.getByRole("button", { name: "Ride out" }).click();
  await expect(page.locator(".hoofDust")).toHaveCount(0);
  const stage = page.locator(".overland");
  const transform = await stage.getAttribute("style");
  await page.getByLabel("Zoom in", { exact: true }).click();
  await expect(stage).not.toHaveAttribute("style", transform!);
  expect(
    await relief.evaluate((el: HTMLCanvasElement) => el.width * el.height),
  ).toBeLessThan(2360000);
});

test("each realm streams its own surface and keeps crossings selectable", async ({
  page,
}) => {
  const errors: string[] = [],
    tiles: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("request", (r) => {
    const name = r.url().match(/terrain-(\d+)\.webp$/);
    if (name) tiles.push(name[1]);
  });
  await page.goto(preview);
  const relief = page.locator(".highlands[data-relief]");
  for (const chapter of ["0", "1", "2", "3", "4", "5"]) {
    if (chapter !== "0")
      await page.getByLabel("Campaign", { exact: true }).selectOption(chapter);
    await expect(relief).toHaveAttribute("data-province", chapter, {
      timeout: 10000,
    });
    const sites = page.getByLabel("Landmark", { exact: true });
    const crossing = (await sites.locator("option").allTextContents()).find(
      (x) => x.endsWith(" Crossing"),
    )!;
    await sites.selectOption({ label: crossing });
    const where = page.locator(".mapPlace[aria-pressed=true]");
    await expect(where).toBeInViewport();
    await expect(where).toHaveAttribute("data-site", await sites.inputValue());
    await expect(where).toBeVisible();
    await page.getByLabel("Zoom in", { exact: true }).click();
    await expect(relief).toBeVisible();
  }
  expect(tiles).toEqual(["0", "1", "2", "3", "4", "5"]);
  expect(errors).toEqual([]);
});

test("a missing region surface still leaves relief, panning and the rider available", async ({
  page,
}) => {
  await page.route("**/terrain-0.webp", (r) => r.abort());
  await page.goto(preview);
  const relief = page.locator(".highlands[data-relief]");
  await expect(relief).toHaveAttribute("data-province", "base", {
    timeout: 10000,
  });
  const field = page.locator(".overland");
  const start = await field.getAttribute("style");
  await page.locator(".countryView").press("ArrowRight");
  await expect(field).not.toHaveAttribute("style", start!);
  await expect(
    page.locator(".standardBearer").first().locator("canvas"),
  ).toBeVisible();
  await expect(relief).toBeVisible();
});
